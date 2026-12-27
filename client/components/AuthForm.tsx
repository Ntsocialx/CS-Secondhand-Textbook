"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ConsentModal } from "@/components/ConsentModal";
import { ContactSharingChoice } from "@/components/ContactSharingChoice";
import { CampusSelect } from "@/components/CampusSelect";
import { fetchJson } from "@/lib/api";
import { legacyCampus } from "@/lib/campuses";
import { isVerifiedStudentEmail, verifiedStudentDomainHint } from "@/lib/studentEmail";

/** Accepts only same-site paths; forms such as "//host" and "/\\host" leave the site. */
function safeReturnPath(requested: string | undefined) {
  if (!requested?.startsWith("/")) return "/browse";
  const url = new URL(requested, window.location.origin);
  return url.origin === window.location.origin ? `${url.pathname}${url.search}${url.hash}` : "/browse";
}

export function AuthForm({ mode, callbackUrl }: { mode: "login" | "register"; callbackUrl?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [gender, setGender] = useState("");
  const [campus, setCampus] = useState("");
  const [faculty, setFaculty] = useState("");
  const [phone, setPhone] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [userAgreement, setUserAgreement] = useState(false);
  const [displayContactDetails, setDisplayContactDetails] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!document.cookie.split("; ").some((cookie) => cookie.startsWith("campus_exchange_cookie_consent="))) {
      setMessage("Please choose your cookie preferences before continuing.");
      return;
    }
    if (!accepted || !userAgreement) {
      setMessage("Please review and accept the privacy notice and user agreement before continuing.");
      return;
    }
    if (mode === "register" && ( !firstName || !lastName )) {
      setMessage("Please enter both your first name and surname.");
      return;
    }
    if (mode === "register" && password !== confirmPassword) {
      setMessage("Passwords do not match. Please enter the same password twice.");
      return;
    }
    if (!isVerifiedStudentEmail(email)) {
      setMessage(`Use your verified student email (${verifiedStudentDomainHint}).`);
      return;
    }
    setBusy(true);
    try {
      if (mode === "register") {
        await fetchJson("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, phone, firstName, lastName, gender, campus, faculty, university: legacyCampus, consent: { accepted, version: "1.0", displayContactDetails } }),
        });
      }
      const result = await signIn("credentials", {
        email,
        password,
        consent: String(accepted),
        redirect: false,
      });
      if (result?.error) {
        if (result.error.toLowerCase().includes("too many")) {
          throw new Error("Too many failed login attempts. Try again in about 5 minutes.");
        }
        if (result.error.includes("SERVICE_UNAVAILABLE")) {
          throw new Error("The sign-in service is unavailable. Try again shortly.");
        }
        throw new Error("Unable to sign in with those details.");
      }
      router.push(safeReturnPath(callbackUrl));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to complete authentication.");
    } finally {
      setBusy(false);
    }
  }

  const switchHref = `${mode === "register" ? "/login" : "/register"}${callbackUrl ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : ""}`;

  return (
    <form onSubmit={submit} className="panel mt-6 space-y-5 p-5 sm:p-6">
      {mode === "register" && (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="label">First name<input required type="text" autoComplete="given-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} /></label>
            <label className="label">Surname<input required type="text" autoComplete="family-name" value={lastName} onChange={(event) => setLastName(event.target.value)} /></label>
            <label className="label">Campus<CampusSelect required value={campus} placeholder="Choose your campus" onChange={setCampus} /></label>
            <label className="label">Faculty<input required type="text" value={faculty} onChange={(event) => setFaculty(event.target.value)} /></label>
          </div>
          <label className="label">Gender (optional)
            <select value={gender} onChange={(event) => setGender(event.target.value)}>
              <option value="">Not specified</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </label>
        </>
      )}
      <label className="label">Student email<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} aria-describedby="student-email-help" /><span id="student-email-help" className="hint">Use your TUT address: {verifiedStudentDomainHint}.</span></label>
      {mode === "register" && <label className="label">Phone or WhatsApp (optional)<input type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} /></label>}
      <PasswordField label="Password" name="password" value={password} onChange={setPassword} visible={showPassword} onToggle={() => setShowPassword((current) => !current)} autoComplete={mode === "register" ? "new-password" : "current-password"} hint={mode === "register" ? "At least 8 characters." : undefined} />
      {mode === "register" && <PasswordField label="Confirm password" name="confirm-password" value={confirmPassword} onChange={setConfirmPassword} visible={showConfirmPassword} onToggle={() => setShowConfirmPassword((current) => !current)} autoComplete="new-password" />}
      <ConsentModal accepted={accepted} userAgreement={userAgreement} onAcceptedChange={setAccepted} onUserAgreementChange={setUserAgreement} />
      {mode === "register" && <ContactSharingChoice checked={displayContactDetails} onChange={setDisplayContactDetails} hint="You can change this on your profile at any time." />}
      {message && <p role="alert" className="notice notice-caution">{message}</p>}
      <button disabled={busy} className="btn btn-primary w-full">{busy ? "Please wait..." : mode === "register" ? "Create account" : "Sign in"}</button>
      <div className="flex flex-wrap justify-between gap-3 text-[15px]">
        <p>{mode === "register" ? "Already have an account?" : "New here?"} <Link href={switchHref} className="link">{mode === "register" ? "Sign in" : "Create an account"}</Link></p>
        {mode === "login" && <Link href="/forgot-password" className="link">Forgot password?</Link>}
      </div>
    </form>
  );
}

function PasswordField({ label, name, value, onChange, visible, onToggle, autoComplete, hint }: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggle: () => void;
  autoComplete: string;
  hint?: string;
}) {
  return (
    <div className="label">
      <label htmlFor={name}>{label}</label>
      <div className="relative">
        <input id={name} required minLength={8} type={visible ? "text" : "password"} autoComplete={autoComplete} value={value} onChange={(event) => onChange(event.target.value)} aria-describedby={hint ? `${name}-help` : undefined} style={{ paddingRight: 72 }} />
        <button type="button" onClick={onToggle} aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`} className="link absolute inset-y-0 right-0 px-4 text-[15px]">{visible ? "Hide" : "Show"}</button>
      </div>
      {hint && <span id={`${name}-help`} className="hint">{hint}</span>}
    </div>
  );
}
