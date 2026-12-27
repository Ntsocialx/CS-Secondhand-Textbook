"use client";

import Link from "next/link";
import { FormEvent, Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { PageShell, PageStatus } from "@/components/MarketplaceChrome";
import { fetchJson, withBearer } from "@/lib/api";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const reportCategories = [
  "Suspicious or misleading listing",
  "Unsafe meetup behaviour",
  "Harassment or inappropriate contact",
  "Other safety concern",
];

export default function ReportPage() {
  return <Suspense fallback={<PageStatus>Loading report form...</PageStatus>}><ReportForm /></Suspense>;
}

function ReportForm() {
  const searchParams = useSearchParams();
  const { data: session, status: sessionStatus } = useSession();
  const target = {
    listingId: searchParams.get("listing") ?? undefined,
    userId: searchParams.get("user") ?? undefined,
  };
  const [category, setCategory] = useState(reportCategories[0]);
  const [description, setDescription] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session?.user.accessToken) {
      setError("Sign in with your student account before submitting a report.");
      return;
    }
    if (!target.listingId && !target.userId) {
      setError("Open the report form from a listing or seller profile so we know what to review.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await fetchJson(`${apiUrl}/api/reports`, withBearer(session.user.accessToken, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, description, ...target }),
      }));
      setSent(true);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to submit the report.");
    } finally {
      setBusy(false);
    }
  }

  const targetLabel = target.listingId ? `listing ${target.listingId}` : target.userId ? `user ${target.userId}` : "";
  const cancelHref = target.listingId ? `/books/${target.listingId}` : "/browse";

  return (
    <PageShell active="Browse">
      <main className="mx-auto w-full max-w-[640px] flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {sent ? (
          <>
            <h1 className="text-3xl font-bold">Report received</h1>
            <p role="status" className="mt-3 leading-7">An administrator will review it. Your report is private, and the other student is not told who sent it.</p>
            <Link href="/browse" className="btn btn-primary mt-6">Back to browse</Link>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-bold">Report a listing or user</h1>
            <p className="mt-3 leading-7 text-muted">Tell us what happened. Only the review team can see your report and who sent it.</p>
            {targetLabel && <p className="mt-4 font-semibold">You are reporting {targetLabel}.</p>}
            <form onSubmit={submit} className="panel mt-5 space-y-5 p-5 sm:p-6">
              <label className="label">Reason
                <select value={category} onChange={(event) => setCategory(event.target.value)}>
                  {reportCategories.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label className="label">What happened?
                <textarea required minLength={10} maxLength={2000} rows={6} value={description} onChange={(event) => setDescription(event.target.value)} aria-describedby="report-help" />
                <span id="report-help" className="hint">Leave out passwords, bank details, and personal information we do not need.</span>
              </label>
              {error && <p role="alert" className="notice notice-caution">{error}</p>}
              {sessionStatus !== "authenticated" && sessionStatus !== "loading" && <p className="notice notice-caution">Sign in to send a report.</p>}
              <div className="flex flex-wrap gap-3">
                <button disabled={busy || sessionStatus !== "authenticated"} className="btn btn-primary">{busy ? "Sending..." : "Send report"}</button>
                <Link href={cancelHref} className="btn btn-secondary">Cancel</Link>
              </div>
            </form>
          </>
        )}
      </main>
    </PageShell>
  );
}
