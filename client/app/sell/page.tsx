"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { CampusSelect } from "@/components/CampusSelect";
import { PageShell } from "@/components/MarketplaceChrome";
import { PaymentDetails, type PaymentInstructions } from "@/components/PaymentDetails";
import { fetchJson, withBearer } from "@/lib/api";
import { isAcceptedProof, readFileAsDataUrl, readPhotoAsDataUrl } from "@/lib/files";
import type { Listing } from "@/lib/listings";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const policyVersion = "2026-09";
const initialForm = {
  title: "",
  courseCode: "",
  price: "",
  condition: "Like New",
  description: "",
  campus: "",
  category: "Textbook",
  isTrade: false,
  tradeRequest: "",
};

export default function Sell() {
  const { data: session } = useSession();
  const [form, setForm] = useState(initialForm);
  const [savedCampus, setSavedCampus] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [listingId, setListingId] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<Listing["paymentStatus"]>();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [instructions, setInstructions] = useState<PaymentInstructions | null>(null);
  const [instructionsError, setInstructionsError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const token = session?.user.accessToken;
    if (!token) return;
    let cancelled = false;
    const headers = withBearer(token);
    fetchJson<{ instructions: PaymentInstructions }>(`${apiUrl}/api/listing-payment-instructions`, headers)
      .then((payload) => { if (!cancelled) setInstructions(payload.instructions); })
      .catch((error: unknown) => {
        if (!cancelled) setInstructionsError(error instanceof Error ? error.message : "Payment instructions are unavailable.");
      });

    const requestedId = new URLSearchParams(window.location.search).get("listing");
    if (requestedId) {
      fetchJson<{ listing: Listing }>(
        `${apiUrl}/api/my-listings/${requestedId}`,
        headers,
      ).then(({ listing }) => {
        if (cancelled) return;
        setEditingId(requestedId);
        setListingId(requestedId);
        setPaymentStatus(listing.paymentStatus);
        setForm({
          title: listing.title,
          courseCode: listing.courseCode,
          price: listing.price ?? "",
          condition: listing.condition,
          description: listing.description,
          campus: listing.campus,
          category: listing.category,
          isTrade: listing.isTrade,
          tradeRequest: listing.tradeRequest ?? "",
        });
        setSavedCampus(listing.campus);
        setImageUrl(listing.imageUrl);
      }).catch((error: unknown) => {
        if (!cancelled) setMessage(error instanceof Error ? error.message : "Unable to load this listing for editing.");
      });
    }
    return () => { cancelled = true; };
  }, [session?.user.accessToken]);

  function update(field: keyof typeof form, value: string | boolean) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setMessage("Choose a JPG, PNG, or WebP book photo up to 5MB.");
      event.target.value = "";
      return;
    }
    setMessage("");
    readPhotoAsDataUrl(file).then(setImageUrl).catch((error: unknown) => {
      event.target.value = "";
      setMessage(error instanceof Error ? error.message : "Unable to read that image.");
    });
  }

  function chooseProof(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    if (file && !isAcceptedProof(file)) {
      setProofFile(null);
      setMessage("Choose a JPEG, PNG, or PDF payment proof up to 5MB.");
      event.target.value = "";
      return;
    }
    setProofFile(file);
  }

  async function submitListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session?.user.accessToken) return;
    setBusy(true);
    setMessage("");
    const payload = {
      ...form,
      price: form.isTrade ? null : Number(form.price),
      imageUrl,
      policyAccepted,
      policyVersion,
    };
    try {
      if (editingId) {
        const result = await fetchJson<{ listing: Listing }>(`${apiUrl}/api/listings/${editingId}`, withBearer(session.user.accessToken, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }));
        setListingId(editingId);
        setPaymentStatus(result.listing.paymentStatus);
        setMessage("Your changes are saved and awaiting the required review.");
      } else {
        const result = await fetchJson<{ listing: { id: string } }>(`${apiUrl}/api/listings`, withBearer(session.user.accessToken, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }));
        setListingId(result.listing.id);
        setPaymentStatus("DUE");
        setMessage("Listing saved privately. Complete the payment step below; it will not be public until payment and content are approved.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save this listing.");
    } finally {
      setBusy(false);
    }
  }

  async function submitProof() {
    if (!session?.user.accessToken || !listingId || !proofFile) return;
    setBusy(true);
    setMessage("");
    try {
      const dataUrl = await readFileAsDataUrl(proofFile);
      await fetchJson(`${apiUrl}/api/listings/${listingId}/payment-proof`, withBearer(session.user.accessToken, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: proofFile.name, dataUrl }),
      }));
      setProofFile(null);
      setPaymentStatus("SUBMITTED");
      setMessage("Proof received. The listing will remain private while an admin verifies payment and reviews the book.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to submit payment proof.");
    } finally {
      setBusy(false);
    }
  }

  const needsPayment = Boolean(listingId) && ["DUE", "REJECTED"].includes(paymentStatus ?? "");
  // A new listing that is already saved must not be submitted twice.
  const savedAsNew = Boolean(listingId) && !editingId;

  return (
    <PageShell active="Sell">
      <main className="mx-auto w-full max-w-[720px] flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="text-3xl font-bold">{editingId ? "Update your listing" : "List a book"}</h1>
        <p className="mt-2 max-w-[62ch] leading-7 text-muted">It costs R5 per book for 30 days, paid by bank transfer. Your book stays private until an admin has checked the payment and approved the listing.</p>

        {!savedAsNew && (
          <form onSubmit={submitListing} className="panel mt-6 space-y-5 p-5 sm:p-6">
            <label className="label">Book title
              <input required maxLength={200} value={form.title} onChange={(event) => update("title", event.target.value)} placeholder="Introduction to Algorithms" />
            </label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="label">Course code
                <input required maxLength={30} value={form.courseCode} onChange={(event) => update("courseCode", event.target.value.toUpperCase())} placeholder="CSC202" />
              </label>
              <label className="label">Type of book
                <select value={form.category} onChange={(event) => update("category", event.target.value)}>
                  <option>Textbook</option><option>Bible</option><option>Comic Book</option><option>Manga</option>
                </select>
              </label>
              <label className="label">Condition
                <select value={form.condition} onChange={(event) => update("condition", event.target.value)}>
                  <option>Like New</option><option>Good</option><option>Acceptable</option><option>Worn</option>
                </select>
              </label>
              <label className="label">Campus
                <CampusSelect required value={form.campus} saved={savedCampus} placeholder="Choose a campus" onChange={(campus) => update("campus", campus)} />
              </label>
            </div>
            <fieldset>
              <legend className="text-[15px] font-semibold">I want to</legend>
              <div className="mt-2 flex flex-wrap gap-x-8 gap-y-3">
                <label className="check"><input type="radio" name="offer" checked={!form.isTrade} onChange={() => update("isTrade", false)} /><span>Sell it</span></label>
                <label className="check"><input type="radio" name="offer" checked={form.isTrade} onChange={() => update("isTrade", true)} /><span>Exchange it for another book</span></label>
              </div>
            </fieldset>
            {form.isTrade ? (
              <label className="label">Book you are looking for
                <input required minLength={5} maxLength={2000} value={form.tradeRequest} onChange={(event) => update("tradeRequest", event.target.value)} placeholder="Title or course code" />
              </label>
            ) : (
              <label className="label">Price in rand
                <input required min="0" max="100000" step="0.01" type="number" inputMode="decimal" value={form.price} onChange={(event) => update("price", event.target.value)} placeholder="350" />
              </label>
            )}
            <label className="label">Description
              <textarea required maxLength={2000} rows={5} value={form.description} onChange={(event) => update("description", event.target.value)} aria-describedby="description-help" />
              <span id="description-help" className="hint">Mention the edition, wear, highlighting, and missing pages.</span>
            </label>
            <div>
              <label className="label">Photo of your book (optional)
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} />
                <span className="hint">JPG, PNG, or WebP, up to 5MB.</span>
              </label>
              {imageUrl && <Image src={imageUrl} alt="Your book photo" width={120} height={150} unoptimized className="mt-3 h-[150px] w-[120px] rounded object-cover" />}
            </div>
            <div className="border-t border-line pt-5">
              <h2 className="text-lg font-bold">Marketplace rules</h2>
              <p className="mt-1 leading-7 text-muted">Only genuine, lawfully owned physical books may be listed. Do not list copied, pirated, counterfeit, stolen, misleading, or unrelated items. Keep descriptions and photos accurate, and do not share private information. <Link className="link" href="/policies" target="_blank">Read the full rules</Link></p>
              <label className="check mt-4 font-semibold">
                <input required type="checkbox" checked={policyAccepted} onChange={(event) => setPolicyAccepted(event.target.checked)} />
                <span>I have read and agree to the current marketplace rules for this listing.</span>
              </label>
            </div>
            {instructionsError && <p role="status" className="notice notice-caution">{instructionsError} You can save the listing now and pay later.</p>}
            {message && <p role="status" className="notice">{message}</p>}
            <div className="flex flex-wrap gap-3">
              <button disabled={busy || !policyAccepted} className="btn btn-primary">{busy ? "Saving..." : editingId ? "Save changes for review" : "Save and continue to payment"}</button>
              <Link href="/listings" className="btn btn-secondary">Cancel</Link>
            </div>
          </form>
        )}

        {savedAsNew && message && <p role="status" className="notice mt-6">{message}</p>}

        {needsPayment && listingId && (
          <section className="panel mt-5 p-5 sm:p-6" aria-labelledby="payment-heading">
            <h2 id="payment-heading" className="text-xl font-bold">Pay the R5 listing fee</h2>
            <p className="mb-4 mt-2 leading-7 text-muted">Make a bank transfer with these details, then upload the proof. Never share your PIN, password, or card details here.</p>
            {instructions ? <PaymentDetails instructions={instructions} listingId={listingId} /> : (
              <p role="alert" className="notice notice-caution">The payment account is not set up yet. Do not transfer money. Your listing is saved privately, and you can pay later from My listings.</p>
            )}
            <label className="label mt-5">Proof of payment
              <input type="file" accept="image/jpeg,image/png,application/pdf" onChange={chooseProof} />
              <span className="hint">JPG, PNG, or PDF, up to 5MB. Hide unrelated transactions, but keep the amount, recipient, date, and reference readable.</span>
            </label>
            <button type="button" disabled={busy || !instructions || !proofFile} onClick={submitProof} className="btn btn-primary mt-5">{busy ? "Uploading..." : "Upload proof"}</button>
          </section>
        )}
        {savedAsNew && <Link href="/listings" className="btn btn-secondary mt-5">Go to my listings</Link>}
      </main>
    </PageShell>
  );
}
