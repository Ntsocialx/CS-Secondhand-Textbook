"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { BookSpine } from "@/components/ListingCard";
import { PageShell, PageStatus } from "@/components/MarketplaceChrome";
import { SafetyNote } from "@/components/SafetyNote";
import { fetchJson, withBearer } from "@/lib/api";
import { campusLabel } from "@/lib/campuses";
import { priceLabel, type Listing } from "@/lib/listings";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export default function Seller() {
  return <Suspense fallback={<PageStatus>Loading seller details...</PageStatus>}><SellerContact /></Suspense>;
}

function SellerContact() {
  const searchParams = useSearchParams();
  const { data: session, status: sessionStatus } = useSession();
  const listingId = searchParams.get("listing") ?? "";
  const [listing, setListing] = useState<Listing | null>(null);
  const [contact, setContact] = useState<{ email: string; phone: string | null; firstName?: string | null; lastName?: string | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [contactConsent, setContactConsent] = useState(false);
  const [contactNotice, setContactNotice] = useState("");

  const sellerName = contact?.firstName || contact?.lastName
    ? [contact?.firstName, contact?.lastName].filter(Boolean).join(" ")
    : "Seller";

  const formattedPhone = contact?.phone ? contact.phone.replace(/\D/g, "") : "";
  const normalizedWhatsAppPhone = formattedPhone
    ? formattedPhone.startsWith("27")
      ? formattedPhone
      : formattedPhone.startsWith("0")
        ? `27${formattedPhone.slice(1)}`
        : formattedPhone
    : "";
  const whatsAppUrl = normalizedWhatsAppPhone
    ? `https://wa.me/${normalizedWhatsAppPhone}?text=${encodeURIComponent(`Hi ${sellerName}, I am interested in getting your listed book ${listing?.title ?? "book"}`)}`
    : "";

  const hasWhatsApp = /^\d{8,15}$/.test(normalizedWhatsAppPhone);

  useEffect(() => {
    if (!session?.user.accessToken || !listingId) return;
    fetchJson<{ listing: Listing }>(`${apiUrl}/api/listings/${listingId}`, withBearer(session.user.accessToken))
      .then((payload) => setListing(payload.listing))
      .catch((e) => setError(e instanceof Error ? e.message : "Unable to load seller details."))
      .finally(() => setLoading(false));
  }, [session?.user.accessToken, listingId]);

  async function revealContact() {
    const currentListing = listing;
    if (!session?.user.accessToken || !listingId || !contactConsent || !currentListing) return;
    const whatsappWindow = window.open("about:blank", "_blank");
    if (whatsappWindow) whatsappWindow.opener = null;
    setBusy(true);
    setError("");
    setContactNotice("");
    try {
      const payload = await fetchJson<{ contact: { email: string; phone: string | null; firstName?: string | null; lastName?: string | null } }>(`${apiUrl}/api/listings/${listingId}/contact`, withBearer(session.user.accessToken));
      setContact(payload.contact);
      const phone = payload.contact.phone?.replace(/\D/g, "") ?? "";
      const normalizedPhone = phone.startsWith("27")
        ? phone
        : phone.startsWith("0")
          ? `27${phone.slice(1)}`
          : phone;
      if (!whatsappWindow) {
        setContactNotice("Your browser blocked the WhatsApp window. Use the button below to continue.");
      } else if (!/^\d{8,15}$/.test(normalizedPhone)) {
        whatsappWindow.close();
        setContactNotice("The seller has no valid WhatsApp number. Their email is shown below.");
      } else {
        const name = [payload.contact.firstName, payload.contact.lastName].filter(Boolean).join(" ") || "Seller";
        const message = `Hi ${name}, I am interested in getting your listed book ${currentListing.title}`;
        whatsappWindow.location.href = `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
      }
    } catch (e) {
      whatsappWindow?.close();
      setError(e instanceof Error ? e.message : "Unable to reveal contact details.");
    } finally {
      setBusy(false);
    }
  }

  if (sessionStatus === "loading" || (listingId && session && loading)) return <PageStatus>Loading seller details...</PageStatus>;
  if (!listingId) return <Unavailable title="No listing selected" detail="Open a book first, then choose Contact seller." />;
  if (!session) {
    return (
      <PageShell active="Browse">
        <main className="mx-auto w-full max-w-[640px] flex-1 px-4 py-12 sm:px-6">
          <h1 className="text-3xl font-bold">Sign in to contact this seller</h1>
          <p className="mt-3 leading-7 text-muted">Only verified TUT students can see a seller’s contact details.</p>
          <Link href={`/login?callbackUrl=${encodeURIComponent(`/seller?listing=${listingId}`)}`} className="btn btn-primary mt-6">Sign in</Link>
        </main>
      </PageShell>
    );
  }
  if (!listing) return <Unavailable title={error || "Listing not found"} detail="It may have been sold, expired, or taken down." />;

  return (
    <PageShell active="Browse">
      <main className="mx-auto w-full max-w-[640px] flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Link href={`/books/${listing.id}`} className="link">Back to the book</Link>
        <h1 className="mt-5 text-3xl font-bold">Contact the seller</h1>
        <div className="panel mt-5 flex min-h-24 overflow-hidden">
          <div className="w-14 shrink-0"><BookSpine listing={listing} /></div>
          <div className="min-w-0 p-4">
            <p className="font-semibold">{listing.title}</p>
            <p className="mt-1 text-[15px] text-muted">{campusLabel(listing.campus)}</p>
            <p className="condensed mt-2 text-xl">{priceLabel(listing)}</p>
          </div>
        </div>

        <section className="panel mt-4 p-5 sm:p-6" aria-live="polite">
          {contact ? (
            <>
              <h2 className="text-xl font-bold">{sellerName}</h2>
              <dl className="mt-4 space-y-3">
                <div><dt className="text-[15px] text-muted">Email</dt><dd className="break-all font-semibold"><a href={`mailto:${contact.email}`} className="link">{contact.email}</a></dd></div>
                {contact.phone && <div><dt className="text-[15px] text-muted">Phone or WhatsApp</dt><dd className="font-semibold"><a href={`tel:${contact.phone}`} className="link">{contact.phone}</a></dd></div>}
              </dl>
            </>
          ) : (
            <>
              <h2 className="text-xl font-bold">See contact details</h2>
              <p className="mt-2 leading-7 text-muted">WhatsApp opens in a new tab with a message ready to send. If the seller has no WhatsApp number, you will see their email instead. Each reveal is recorded.</p>
              <label className="check mt-4">
                <input type="checkbox" checked={contactConsent} onChange={(event) => setContactConsent(event.target.checked)} />
                <span>I agree to reveal this seller’s contact details for this listing and continue to WhatsApp.</span>
              </label>
              <button type="button" onClick={revealContact} disabled={busy || !contactConsent} className="btn btn-primary mt-5 w-full">{busy ? "Opening WhatsApp..." : "Contact seller on WhatsApp"}</button>
            </>
          )}
          {error && <p role="alert" className="notice notice-caution mt-4">{error}</p>}
          {contactNotice && <p role="status" className="notice mt-4">{contactNotice}</p>}
          {contact && <a href={hasWhatsApp ? whatsAppUrl : `mailto:${contact.email}`} target="_blank" rel="noreferrer noopener" className="btn btn-primary mt-4 w-full">{hasWhatsApp ? "Open WhatsApp" : "Email seller"}</a>}
        </section>

        <div className="mt-4"><SafetyNote exchange={listing.isTrade} /></div>
        <p className="mt-5"><Link href={`/report?listing=${listing.id}`} className="link">Report this listing</Link></p>
      </main>
    </PageShell>
  );
}

function Unavailable({ title, detail }: { title: string; detail: string }) {
  return (
    <PageShell active="Browse">
      <main className="mx-auto w-full max-w-[640px] flex-1 px-4 py-12 sm:px-6">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mt-2 text-muted">{detail}</p>
        <Link href="/browse" className="btn btn-primary mt-6">Browse books</Link>
      </main>
    </PageShell>
  );
}
