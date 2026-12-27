"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageShell } from "@/components/MarketplaceChrome";
import { BookSpine, ListingCard, ListingGridSkeleton } from "@/components/ListingCard";
import { fetchJson } from "@/lib/api";
import type { Listing } from "@/lib/listings";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const gridClass = "mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3";
const spineHeights = ["h-[290px]", "h-[250px]", "h-[320px]", "h-[270px]", "h-[300px]", "h-[240px]"];

export default function Home() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchJson<{ listings: Listing[] }>(`${apiUrl}/api/public/listings`)
      .then((payload) => { if (!cancelled) { setError(""); setListings(payload.listings); } })
      .catch((requestError: unknown) => { if (!cancelled) setError(requestError instanceof Error ? requestError.message : "Unable to load approved listings."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [retryCount]);

  return (
    <PageShell>
      <main className="flex-1">
        <section className="border-b-[10px] border-ink bg-white">
          <div className="mx-auto grid max-w-[1160px] items-end gap-10 px-4 sm:px-6 lg:min-h-[440px] lg:grid-cols-[1fr_auto]">
            <div className="max-w-[640px] self-center py-12 sm:py-16">
              <h1 className="condensed text-[clamp(2.75rem,8vw,4.75rem)] leading-[0.98] tracking-[-0.01em]">Your next textbook is already on campus.</h1>
              <p className="mt-5 max-w-[52ch] text-lg leading-7 text-muted">Buy, sell, or swap secondhand books with other TUT students, and meet in person to hand them over.</p>
              <form action="/browse" role="search" className="mt-8">
                <label htmlFor="home-search" className="font-semibold">Search by course code or title</label>
                <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                  <input id="home-search" name="q" type="search" required maxLength={100} placeholder="CSC202 or Calculus" className="field !mt-0 min-h-[52px] text-lg" />
                  <button className="btn btn-primary min-h-[52px] shrink-0 px-7">Find books</button>
                </div>
              </form>
            </div>
            {/* The same books are listed with full details below, so this shelf is hidden from assistive tech. */}
            <div aria-hidden="true" className="hidden items-end gap-1.5 lg:flex">
              {listings.map((listing, index) => (
                <Link key={listing.id} href={`/books/${listing.id}`} tabIndex={-1} title={listing.title} className={`w-[58px] overflow-hidden rounded-t-sm transition-transform hover:-translate-y-2 ${spineHeights[index % spineHeights.length]}`}>
                  <BookSpine listing={listing} />
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1160px] px-4 py-12 sm:px-6 sm:py-16">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 className="text-2xl font-bold sm:text-3xl">Latest books</h2>
            <Link href="/browse" className="link">Browse all books</Link>
          </div>
          <p className="mt-2 text-muted">Every listing is checked against the marketplace rules before it appears.</p>

          {loading ? <ListingGridSkeleton className={gridClass} /> : error ? (
            <div role="alert" className="notice notice-caution mt-6 flex flex-wrap items-center justify-between gap-4">
              <span>{error}</span>
              <button type="button" onClick={() => { setLoading(true); setRetryCount((count) => count + 1); }} className="btn btn-secondary">Try again</button>
            </div>
          ) : listings.length ? (
            <div className={gridClass}>{listings.map((listing) => <ListingCard key={listing.id} listing={listing} />)}</div>
          ) : (
            <div className="panel mt-6 p-6 sm:p-8">
              <h3 className="text-lg font-bold">No books are listed yet</h3>
              <p className="mt-1 text-muted">List yours and it will appear here once it is approved.</p>
              <Link href="/sell" className="btn btn-primary mt-5">List a book</Link>
            </div>
          )}
        </section>

        <section className="border-t border-line bg-white">
          <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-6 px-4 py-10 sm:px-6">
            <div>
              <h2 className="text-2xl font-bold">Finished with a textbook?</h2>
              <p className="mt-2 max-w-[60ch] leading-7 text-muted">List it for R5 for 30 days. You agree the price or swap directly with the other student.</p>
            </div>
            <Link href="/sell" className="btn btn-primary">List a book</Link>
          </div>
        </section>
      </main>
    </PageShell>
  );
}
