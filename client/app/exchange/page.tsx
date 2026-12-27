"use client";

import Link from "next/link";
import { FormEvent, Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { PageShell, PageStatus } from "@/components/MarketplaceChrome";
import { SafetyNote } from "@/components/SafetyNote";
import { fetchJson, withBearer } from "@/lib/api";
import type { Listing } from "@/lib/listings";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

type ExchangeRequest = {
  id: string;
  listingId: string;
  listingTitle: string;
  listingStatus: string;
  offeredBookTitle: string;
  offeredBookCourse: string;
  conditionPreference: string | null;
  notes: string | null;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  createdAt: string;
  respondedAt: string | null;
  requesterFirstName?: string;
  requesterLastName?: string;
};

export default function ExchangePage() {
  return <Suspense fallback={<PageStatus>Loading exchange requests...</PageStatus>}><ExchangePageContent /></Suspense>;
}

function ExchangePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status: sessionStatus } = useSession();
  const listingId = searchParams.get("listing") ?? "";
  const [listing, setListing] = useState<Listing | null>(null);
  const [incoming, setIncoming] = useState<ExchangeRequest[]>([]);
  const [outgoing, setOutgoing] = useState<ExchangeRequest[]>([]);
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState("");
  const [condition, setCondition] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const token = session?.user.accessToken;

  const loadRequests = useCallback(async () => {
    if (!token) return;
    const result = await fetchJson<{ incoming: ExchangeRequest[]; outgoing: ExchangeRequest[] }>(
      `${apiUrl}/api/my-exchanges`,
      withBearer(token),
    );
    setIncoming(result.incoming);
    setOutgoing(result.outgoing);
  }, [token]);

  useEffect(() => {
    if (!token) {
      return;
    }
    let cancelled = false;
    const load = async () => {
      try {
        const [requests, target] = await Promise.all([
          fetchJson<{ incoming: ExchangeRequest[]; outgoing: ExchangeRequest[] }>(
            `${apiUrl}/api/my-exchanges`,
            withBearer(token),
          ),
          listingId
            ? fetchJson<{ listing: Listing }>(`${apiUrl}/api/listings/${listingId}`, withBearer(token))
            : Promise.resolve(null),
        ]);
        if (!cancelled) {
          setIncoming(requests.incoming);
          setOutgoing(requests.outgoing);
          setListing(target?.listing ?? null);
          setError("");
        }
      } catch (requestError) {
        if (!cancelled) setError(requestError instanceof Error ? requestError.message : "Unable to load exchange requests.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [listingId, sessionStatus, token]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !listingId) return;
    setBusyId("new");
    setError("");
    setNotice("");
    try {
      const result = await fetchJson<{ exchange: { id: string } }>(`${apiUrl}/api/exchanges`, withBearer(token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId,
          offeredBookTitle: title,
          offeredBookCourse: course,
          conditionPreference: condition || null,
          notes,
        }),
      }));
      router.push(`/exchange/confirmation?id=${encodeURIComponent(result.exchange.id)}`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to send this exchange request.");
    } finally {
      setBusyId(null);
    }
  }

  async function decide(requestId: string, nextStatus: "ACCEPTED" | "DECLINED") {
    if (!token) return;
    setBusyId(requestId);
    setError("");
    setNotice("");
    try {
      await fetchJson(`${apiUrl}/api/exchanges/${requestId}`, withBearer(token, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      }));
      await loadRequests();
      setNotice(`Exchange request ${nextStatus.toLowerCase()}.`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to update this exchange request.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <PageShell active="Exchanges">
      <main className="mx-auto w-full max-w-[860px] flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="text-3xl font-bold">Exchanges</h1>
        <p className="mt-2 max-w-[65ch] leading-7 text-muted">Answer requests for your books and follow the ones you sent. You arrange the meetup directly with the other student.</p>
        {error && <p role="alert" className="notice notice-caution mt-5">{error}</p>}
        {notice && <p role="status" className="notice notice-success mt-5">{notice}</p>}
        {(sessionStatus === "loading" || (Boolean(token) && loading)) ? <p role="status" className="mt-8 text-muted">Loading exchange requests...</p> : (
          <div className="mt-8 space-y-10">
            {listingId && (
              <section className="panel p-5 sm:p-6">
                <h2 className="text-xl font-bold">Request an exchange</h2>
                {!listing ? <p className="mt-2 text-muted">This listing is not available.</p>
                  : !listing.isTrade ? <p className="mt-2 text-muted">This book is for sale only, so it does not accept exchange requests.</p>
                    : (
                      <>
                        <p className="mt-3 font-semibold">{listing.title}</p>
                        <p className="mt-1 text-muted">The owner is looking for: {listing.tradeRequest}</p>
                        <form onSubmit={submit} className="mt-5 grid gap-5 sm:grid-cols-2">
                          <label className="label">Title of the book you offer
                            <input required minLength={2} maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} />
                          </label>
                          <label className="label">Its course code
                            <input required minLength={2} maxLength={30} value={course} onChange={(event) => setCourse(event.target.value)} />
                          </label>
                          <label className="label sm:col-span-2">Condition you prefer (optional)
                            <select value={condition} onChange={(event) => setCondition(event.target.value)}>
                              <option value="">No preference</option>
                              <option>Like New</option>
                              <option>Good</option>
                              <option>Acceptable</option>
                              <option>Worn</option>
                            </select>
                          </label>
                          <label className="label sm:col-span-2">Note to the owner (optional)
                            <textarea maxLength={1000} rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} aria-describedby="note-help" />
                            <span id="note-help" className="hint">Only you and the owner can see this. Leave out contact and payment details.</span>
                          </label>
                          <div className="sm:col-span-2">
                            <button disabled={busyId === "new"} className="btn btn-primary">{busyId === "new" ? "Sending..." : "Send exchange request"}</button>
                          </div>
                        </form>
                      </>
                    )}
              </section>
            )}
            <section>
              <h2 className="text-xl font-bold">Requests for your books</h2>
              <RequestList requests={incoming} empty="When a student offers a swap for one of your books, it appears here." onDecision={decide} busyId={busyId} />
            </section>
            <section>
              <h2 className="text-xl font-bold">Requests you sent</h2>
              <RequestList requests={outgoing} empty="Open a book marked “For exchange” to offer one of yours." />
            </section>
            <SafetyNote exchange />
          </div>
        )}
      </main>
    </PageShell>
  );
}

const statusStyles: Record<ExchangeRequest["status"], { label: string; className: string }> = {
  PENDING: { label: "Waiting for an answer", className: "bg-caution text-caution-ink" },
  ACCEPTED: { label: "Accepted", className: "bg-available-tint text-[#0c5a43]" },
  DECLINED: { label: "Declined", className: "bg-page text-muted" },
};

function RequestList({
  requests,
  empty,
  onDecision,
  busyId,
}: {
  requests: ExchangeRequest[];
  empty: string;
  onDecision?: (id: string, status: "ACCEPTED" | "DECLINED") => void;
  busyId?: string | null;
}) {
  if (!requests.length) return <p className="mt-2 text-muted">{empty}</p>;
  return (
    <ul className="panel mt-3 divide-y divide-line">
      {requests.map((request) => (
        <li key={request.id} className="p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            {request.listingStatus === "ACTIVE" ? <Link href={`/books/${request.listingId}`} className="link text-lg">{request.listingTitle}</Link> : <span className="text-lg font-semibold">{request.listingTitle}</span>}
            <span className={`rounded px-2.5 py-1 text-sm font-semibold ${statusStyles[request.status].className}`}>{statusStyles[request.status].label}</span>
          </div>
          <p className="mt-2">Offered: <span className="font-semibold">{request.offeredBookTitle}</span> ({request.offeredBookCourse})</p>
          {request.requesterFirstName && <p className="mt-1 text-[15px] text-muted">From {request.requesterFirstName} {request.requesterLastName ?? ""}</p>}
          {request.conditionPreference && <p className="mt-1 text-[15px] text-muted">Preferred condition: {request.conditionPreference}</p>}
          {request.notes && <p className="mt-3 max-w-[65ch] whitespace-pre-wrap break-words leading-6">{request.notes}</p>}
          <p className="mt-2 text-[15px] text-muted">Sent {new Date(request.createdAt).toLocaleDateString()}{request.listingStatus === "SOLD" ? ". This book has been sold." : ""}</p>
          {onDecision && request.status === "PENDING" && request.listingStatus === "ACTIVE" && (
            <div className="mt-4 flex gap-3">
              <button type="button" disabled={busyId === request.id} onClick={() => onDecision(request.id, "ACCEPTED")} className="btn btn-primary">Accept</button>
              <button type="button" disabled={busyId === request.id} onClick={() => onDecision(request.id, "DECLINED")} className="btn btn-secondary">Decline</button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
