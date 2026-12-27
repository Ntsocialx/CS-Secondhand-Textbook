"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { BookSpine } from "@/components/ListingCard";
import { PageShell, PageStatus } from "@/components/MarketplaceChrome";
import { SafetyNote } from "@/components/SafetyNote";
import { fetchJson, withBearer } from "@/lib/api";
import { campusLabel } from "@/lib/campuses";
import { priceLabel, type Listing } from "@/lib/listings";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export default function BookDetails() {
  const params = useParams<{ id: string }>();
  const { data: session, status } = useSession();
  const [listing, setListing] = useState<Listing | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!params.id || !session?.user.accessToken) return;
    fetchJson<{ listing: Listing }>(`${apiUrl}/api/listings/${params.id}`, withBearer(session.user.accessToken))
      .then((payload) => setListing(payload.listing))
      .catch((requestError: unknown) => setError(requestError instanceof Error ? requestError.message : "Unable to load the listing."));
  }, [params.id, session?.user.accessToken]);

  if (status === "loading" || (session?.user.accessToken && !listing && !error)) {
    return <PageStatus>Loading book...</PageStatus>;
  }
  if (!listing || error) {
    return (
      <PageShell active="Browse">
        <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-12 sm:px-6">
          <h1 className="text-2xl font-bold">{error || "This listing is not available."}</h1>
          <p className="mt-2 text-muted">It may have been sold, expired, or taken down.</p>
          <Link href="/browse" className="btn btn-primary mt-6">Browse other books</Link>
        </main>
      </PageShell>
    );
  }

  const facts = [
    ["Course code", listing.courseCode],
    ["Condition", listing.condition],
    ["Campus", campusLabel(listing.campus)],
    ["Type of book", listing.category],
  ];

  return (
    <PageShell active="Browse">
      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Link href="/browse" className="link">Back to browse</Link>
        <div className="mt-5 grid items-start gap-8 lg:grid-cols-[420px_1fr] lg:gap-12">
          <div className={`flex overflow-hidden rounded-md ${listing.imageUrl ? "h-[380px] sm:h-[500px]" : "h-[240px] sm:h-[420px]"}`}>
            <div className={listing.imageUrl ? "w-20 shrink-0 sm:w-24" : "w-32 shrink-0 sm:w-40"}><BookSpine listing={listing} large /></div>
            {listing.imageUrl ? (
              <div className="relative flex-1 bg-white"><Image src={listing.imageUrl} alt={`Photo of ${listing.title}`} fill unoptimized className="object-contain" /></div>
            ) : (
              <p className="flex flex-1 items-end border border-l-0 border-line bg-white p-5 text-[15px] text-muted">The seller has not added a photo. Ask to see the book before you agree.</p>
            )}
          </div>

          <div>
            <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{listing.title}</h1>
            <p className={`condensed mt-4 text-5xl leading-none ${listing.isTrade ? "text-available" : ""}`}>{priceLabel(listing)}</p>
            {listing.isTrade && <p className="mt-3 text-lg"><span className="font-semibold">Looking for:</span> {listing.tradeRequest}</p>}

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={`/seller?listing=${listing.id}`} className="btn btn-primary min-h-[52px] px-7">Contact seller</Link>
              {listing.isTrade && <Link href={`/exchange?listing=${listing.id}`} className="btn btn-secondary min-h-[52px] px-7">Request an exchange</Link>}
            </div>

            <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-line py-5">
              {facts.map(([term, value]) => (
                <div key={term}><dt className="text-[15px] text-muted">{term}</dt><dd className="font-semibold break-words">{value}</dd></div>
              ))}
            </dl>

            <h2 className="mt-7 text-xl font-bold">Description</h2>
            <p className="mt-2 max-w-[68ch] whitespace-pre-wrap break-words leading-7">{listing.description}</p>
            <div className="mt-7"><SafetyNote exchange={listing.isTrade} /></div>
            <p className="mt-5"><Link href={`/report?listing=${listing.id}`} className="link">Report this listing</Link></p>
          </div>
        </div>
      </main>
    </PageShell>
  );
}
