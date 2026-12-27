"use client";

import { FormEvent, useState } from "react";
import { AccountShell } from "@/components/MarketplaceChrome";
import { fetchJson } from "@/lib/api";
import { isVerifiedStudentEmail, verifiedStudentDomainHint } from "@/lib/studentEmail";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    if (!isVerifiedStudentEmail(email)) {
      setError(`Enter a valid university-issued email (${verifiedStudentDomainHint}).`);
      return;
    }
    setBusy(true);
    try {
      const result = await fetchJson<{ message: string }>("/api/auth/password-reset/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setMessage(result.message);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Password reset is temporarily unavailable.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AccountShell backHref="/login" backLabel="Back to sign in">
      <h1 className="text-3xl font-bold">Forgot your password?</h1>
      <p className="mt-2 leading-7 text-muted">Enter your student email. If an account exists, we’ll send a time-limited reset link.</p>
      <form onSubmit={submit} className="panel mt-6 space-y-5 p-5 sm:p-6">
        <label className="label">Student email
          <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@student.tut.ac.za" />
        </label>
        {error && <p role="alert" className="notice notice-caution">{error}</p>}
        {message && <p role="status" className="notice notice-success">{message}</p>}
        <button disabled={busy} className="btn btn-primary w-full">{busy ? "Sending..." : "Send reset link"}</button>
      </form>
    </AccountShell>
  );
}
