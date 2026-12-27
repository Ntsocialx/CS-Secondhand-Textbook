"use client";

import Link from "next/link";
import Image from "next/image";
import { ChangeEvent, useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { BookSpine } from "@/components/ListingCard";
import { PageShell } from "@/components/MarketplaceChrome";
import { PaymentDetails, type PaymentInstructions } from "@/components/PaymentDetails";
import { fetchJson, withBearer } from "@/lib/api";
import { campusLabel } from "@/lib/campuses";
import { isAcceptedProof, readFileAsDataUrl } from "@/lib/files";
import { priceLabel, type Listing } from "@/lib/listings";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export default function Listings() {
  const { data: session } = useSession();
  const [listings, setListings] = useState<Listing[]>([]);
  const [instructions, setInstructions] = useState<PaymentInstructions | null>(null);
  const [instructionsError, setInstructionsError] = useState("");
  const [proofs, setProofs] = useState<Record<string, File | undefined>>({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmSoldId, setConfirmSoldId] = useState<string | null>(null);
  const token = session?.user.accessToken;

  const loadListings = useCallback(async () => {
    if (!token) return;
    try {
      const payload = await fetchJson<{ listings: Listing[] }>(`${apiUrl}/api/my-listings`, withBearer(token));
      setListings(payload.listings);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load your listings.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetchJson<{ listings: Listing[] }>(`${apiUrl}/api/my-listings`, withBearer(token))
      .then((payload) => { if (!cancelled) setListings(payload.listings); })
      .catch((error: unknown) => { if (!cancelled) setMessage(error instanceof Error ? error.message : "Unable to load your listings."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    fetchJson<{ instructions: PaymentInstructions }>(`${apiUrl}/api/listing-payment-instructions`, withBearer(token))
      .then((payload) => { if (!cancelled) setInstructions(payload.instructions); })
      .catch((error: unknown) => { if (!cancelled) setInstructionsError(error instanceof Error ? error.message : "Payment instructions are unavailable."); });
    return () => { cancelled = true; };
  }, [loadListings, token]);

  async function uploadProof(id: string) {
    const file = proofs[id];
    if (!token || !file) return;
    setBusyId(id);
    setMessage("");
    try {
      const dataUrl = await readFileAsDataUrl(file);
      await fetchJson(`${apiUrl}/api/listings/${id}/payment-proof`, withBearer(token, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: file.name, dataUrl }),
      }));
      setProofs((current) => ({ ...current, [id]: undefined }));
      setMessage("Payment proof submitted. Your listing remains private during payment and content review.");
      await loadListings();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to submit payment proof.");
    } finally {
      setBusyId(null);
    }
  }

  async function renewListing(id: string) {
    if (!token) return;
    setBusyId(id);
    setMessage("");
    try {
      await fetchJson(`${apiUrl}/api/listings/${id}/renew`, withBearer(token, { method: "POST" }));
      setMessage("Renewal started. Transfer R5 using the payment details below, then upload your new proof.");
      await loadListings();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to renew the listing.");
    } finally {
      setBusyId(null);
    }
  }

  async function markSold(id: string) {
    if (!token) return;
    setBusyId(id);
    setMessage("");
    try {
      await fetchJson(`${apiUrl}/api/listings/${id}/sold`, withBearer(token, { method: "POST" }));
      setConfirmSoldId(null);
      setMessage("Marked as sold. The book no longer appears in Browse.");
      await loadListings();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to update the listing.");
    } finally {
      setBusyId(null);
    }
  }

  function chooseProof(id: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file && !isAcceptedProof(file)) {
      setProofs((current) => ({ ...current, [id]: undefined }));
      setMessage("Choose a JPEG, PNG, or PDF payment proof up to 5MB.");
      event.target.value = "";
      return;
    }
    setProofs((current) => ({ ...current, [id]: file }));
  }

  return (
    <PageShell active="My Listings">
      <main className="mx-auto w-full max-w-[860px] flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold">My listings</h1>
          <Link href="/sell" className="btn btn-primary">List a book</Link>
        </div>
        {message && <p role="status" className="notice mt-5">{message}</p>}
        {instructionsError && <p role="alert" className="notice notice-caution mt-4">{instructionsError}</p>}
        {loading ? <p role="status" className="mt-8 text-muted">Loading your listings...</p> : listings.length === 0 ? (
          <div className="panel mt-6 p-6 sm:p-8">
            <h2 className="text-lg font-bold">You have no listings</h2>
            <p className="mt-1 text-muted">Add a book and follow its payment and review here.</p>
          </div>
        ) : (
          <ul className="mt-6 space-y-5">
            {listings.map((listing) => {
              const canUploadProof = listing.status === "PENDING_PAYMENT" && ["DUE", "REJECTED"].includes(listing.paymentStatus ?? "");
              const busy = busyId === listing.id;
              const reviewNote = listing.paymentReviewReason || listing.moderationReviewReason;
              return (
                <li key={listing.id} className="panel flex overflow-hidden">
                  <div className="w-12 shrink-0 sm:w-14"><BookSpine listing={listing} /></div>
                  <div className="min-w-0 flex-1 p-4 sm:p-5">
                    <div className="flex gap-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold text-muted">{statusLabel(listing)}</p>
                        <h2 className="mt-1 text-lg font-bold leading-snug">{listing.title}</h2>
                        <p className="mt-1 text-[15px] text-muted">{listing.condition}, {campusLabel(listing.campus)}</p>
                        <p className="condensed mt-2 text-2xl leading-none">{priceLabel(listing)}</p>
                        {listing.expiresAt && listing.status === "ACTIVE" && <p className="mt-2 text-[15px] text-muted">Listed until {new Date(listing.expiresAt).toLocaleDateString()}</p>}
                      </div>
                      {listing.imageUrl && <Image src={listing.imageUrl} alt="" width={84} height={112} unoptimized className="h-28 w-[84px] shrink-0 rounded object-cover" />}
                    </div>

                    <ListingProgress listing={listing} />

                    {reviewNote && <p className="notice notice-caution mt-4"><b>Review note:</b> {reviewNote}</p>}
                    {listing.status === "REJECTED" && <Link href={`/sell?listing=${listing.id}`} className="btn btn-primary mt-4">Edit and resubmit</Link>}

                    {canUploadProof && (
                      <div className="mt-5 border-t border-line pt-5">
                        <h3 className="text-lg font-bold">Pay the listing fee</h3>
                        <p className="mb-4 mt-1 leading-6 text-muted">Pay by bank transfer, then upload the proof here.</p>
                        {instructions && <PaymentDetails instructions={instructions} listingId={listing.id} />}
                        <label className="label mt-4">Proof of payment
                          <input type="file" accept="image/jpeg,image/png,application/pdf" onChange={(event: ChangeEvent<HTMLInputElement>) => chooseProof(listing.id, event)} />
                          <span className="hint">JPG, PNG, or PDF, up to 5MB. Hide unrelated transactions, but keep the amount, recipient, date, and reference readable.</span>
                        </label>
                        <button type="button" disabled={!instructions || !proofs[listing.id] || busy} onClick={() => void uploadProof(listing.id)} className="btn btn-primary mt-4">{busy ? "Uploading..." : "Upload proof"}</button>
                      </div>
                    )}
                    {listing.status === "EXPIRED" && <button type="button" disabled={busy} onClick={() => void renewListing(listing.id)} className="btn btn-primary mt-4">{busy ? "Starting..." : "Renew for R5 for 30 days"}</button>}
                    {listing.status === "ACTIVE" && (confirmSoldId === listing.id ? (
                      <div role="group" aria-label={`Mark ${listing.title} as sold`} className="notice notice-caution mt-4">
                        <p><b>Mark this book as sold?</b> It leaves Browse, pending exchange requests are declined, and this cannot be undone.</p>
                        <div className="mt-3 flex flex-wrap gap-3">
                          <button type="button" autoFocus disabled={busy} onClick={() => setConfirmSoldId(null)} className="btn btn-secondary">Keep it listed</button>
                          <button type="button" disabled={busy} onClick={() => void markSold(listing.id)} className="btn btn-primary">{busy ? "Saving..." : "Yes, mark as sold"}</button>
                        </div>
                      </div>
                    ) : <button type="button" disabled={busy} onClick={() => setConfirmSoldId(listing.id)} className="btn btn-secondary mt-4">Mark as sold</button>)}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </PageShell>
  );
}

const progressSteps = ["Pay R5 and send proof", "Payment check", "Book review"];
const currentStep: Partial<Record<Listing["status"], number>> = {
  PENDING_PAYMENT: 0,
  PENDING_PAYMENT_REVIEW: 1,
  PENDING_CONTENT_REVIEW: 2,
};

/** Shown only while a listing is moving towards publication. */
function ListingProgress({ listing }: { listing: Listing }) {
  const current = currentStep[listing.status];
  if (current === undefined) return null;
  return (
    <ol aria-label="Steps before your book appears in Browse" className="mt-4 grid grid-cols-3 gap-2">
      {progressSteps.map((step, index) => (
        <li key={step} aria-current={index === current ? "step" : undefined} className={`border-t-4 pt-2 text-sm leading-snug ${index < current ? "border-available" : index === current ? "border-action font-bold" : "border-line text-muted"}`}>
          {step}<span className="sr-only">{index < current ? " (done)" : index > current ? " (not started)" : ""}</span>
        </li>
      ))}
    </ol>
  );
}

function statusLabel(listing: Listing) {
  if (listing.status === "ACTIVE") return "Live in Browse";
  if (listing.status === "SOLD") return "Sold";
  if (listing.status === "EXPIRED") return "Expired";
  if (listing.status === "PENDING_PAYMENT_REVIEW") return "We are checking your payment";
  if (listing.status === "PENDING_CONTENT_REVIEW") return "We are reviewing your book";
  if (listing.status === "PENDING_PAYMENT") return listing.paymentStatus === "REJECTED" ? "Payment proof needs attention" : "Payment needed";
  if (listing.status === "REJECTED") return "Changes needed";
  return "Withdrawn";
}
