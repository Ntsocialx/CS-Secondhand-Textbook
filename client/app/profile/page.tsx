"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { CampusSelect } from "@/components/CampusSelect";
import { ContactSharingChoice } from "@/components/ContactSharingChoice";
import { PageShell, PageStatus } from "@/components/MarketplaceChrome";
import { fetchJson, withBearer } from "@/lib/api";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

type ProfileUser = {
  first_name: string | null;
  last_name: string | null;
  gender: string | null;
  phone: string | null;
  campus: string | null;
  faculty: string | null;
  contact_display_consent: boolean;
};

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [savedCampus, setSavedCampus] = useState("");
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    gender: "",
    phone: "",
    campus: "",
    faculty: "",
    displayContactDetails: false,
  });

  useEffect(() => {
    if (!session?.user.accessToken) return;
    fetchJson<{ user: ProfileUser }>(`${apiUrl}/api/users/me`, withBearer(session.user.accessToken))
      .then((payload) => {
        const u = payload.user;
        setSavedCampus(u.campus || "");
        setForm({
          firstName: u.first_name || "",
          lastName: u.last_name || "",
          gender: u.gender || "",
          phone: u.phone || "",
          campus: u.campus || "",
          faculty: u.faculty || "",
          displayContactDetails: u.contact_display_consent === true,
        });
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Unable to load profile."))
      .finally(() => setLoading(false));
  }, [session?.user.accessToken]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!session?.user.accessToken) return;
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      await fetchJson(`${apiUrl}/api/users/me`, withBearer(session.user.accessToken, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: form.firstName,
          lastName: form.lastName,
          gender: form.gender,
          phone: form.phone,
          campus: form.campus,
          faculty: form.faculty,
          displayContactDetails: form.displayContactDetails,
        }),
      }));
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update profile.");
    } finally {
      setBusy(false);
    }
  }

  if (status === "loading" || (session && loading)) return <PageStatus>Loading your profile...</PageStatus>;
  if (!session) {
    return (
      <PageShell active="Profile">
        <main className="mx-auto w-full max-w-[640px] flex-1 px-4 py-12 sm:px-6">
          <h1 className="text-3xl font-bold">Sign in to see your profile</h1>
          <Link href="/login?callbackUrl=%2Fprofile" className="btn btn-primary mt-6">Sign in</Link>
        </main>
      </PageShell>
    );
  }

  return (
    <PageShell active="Profile">
      <main className="mx-auto w-full max-w-[640px] flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="text-3xl font-bold">Your profile</h1>
        <form onSubmit={submit} onChange={() => setSaved(false)} className="panel mt-5 space-y-5 p-5 sm:p-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="label">First name<input required type="text" autoComplete="given-name" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></label>
            <label className="label">Surname<input required type="text" autoComplete="family-name" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></label>
            <label className="label">Campus<CampusSelect required value={form.campus} saved={savedCampus} placeholder="Choose your campus" onChange={(campus) => setForm({ ...form, campus })} /></label>
            <label className="label">Faculty<input required type="text" value={form.faculty} onChange={(e) => setForm({ ...form, faculty: e.target.value })} /></label>
          </div>
          <label className="label">Phone or WhatsApp (optional)<input type="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
          <ContactSharingChoice checked={form.displayContactDetails} onChange={(displayContactDetails) => setForm({ ...form, displayContactDetails })} hint="Without this, buyers cannot contact you about your listings. Each time someone views your details, it is recorded." />
          <label className="label">Gender (optional)
            <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
              <option value="">Not specified</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </label>
          {error && <p role="alert" className="notice notice-caution">{error}</p>}
          {saved && <p role="status" className="notice notice-success">Changes saved.</p>}
          <button disabled={busy} className="btn btn-primary">{busy ? "Saving..." : "Save changes"}</button>
        </form>
      </main>
    </PageShell>
  );
}
