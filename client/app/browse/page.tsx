"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { CampusSelect } from "@/components/CampusSelect";
import { ListingCard, ListingGridSkeleton } from "@/components/ListingCard";
import { PageShell, PageStatus } from "@/components/MarketplaceChrome";
import { fetchJson, withBearer } from "@/lib/api";
import { campusLabel } from "@/lib/campuses";
import type { Listing } from "@/lib/listings";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const filterKeys = ["category", "courseCode", "isTrade", "condition", "campus", "minPrice", "maxPrice"] as const;
type FilterKey = (typeof filterKeys)[number];
type SearchKey = FilterKey | "q" | "sort";
const gridClass = "mt-5 grid gap-4 xl:grid-cols-2";

type Results = { request: string; listings: Listing[]; error: string };

export default function BrowsePage() {
  return <Suspense fallback={<PageStatus>Loading books...</PageStatus>}><Browse /></Suspense>;
}

/** The URL is the single source of truth, so Back, refresh, and shared links keep the search. */
function setSearch(changes: Partial<Record<SearchKey, string>>) {
  const params = new URLSearchParams(window.location.search);
  for (const [key, value] of Object.entries(changes)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  const query = params.toString();
  window.history.replaceState(null, "", query ? `/browse?${query}` : "/browse");
}

function filterLabel(key: FilterKey, value: string) {
  if (key === "isTrade") return value === "true" ? "For exchange" : "For sale";
  if (key === "minPrice") return `From R${value}`;
  if (key === "maxPrice") return `Up to R${value}`;
  return key === "campus" ? campusLabel(value) : value;
}

function Browse() {
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const token = session?.user.accessToken;
  const [results, setResults] = useState<Results | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [clearCount, setClearCount] = useState(0);

  const valueOf = (key: SearchKey) => searchParams.get(key) ?? "";
  const activeFilters = filterKeys.filter((key) => valueOf(key));
  const query = new URLSearchParams();
  for (const key of ["q", ...filterKeys] as const) {
    const value = valueOf(key).trim();
    if (value) query.set(key, value);
  }
  query.set("sort", valueOf("sort") || "newest");
  const queryString = query.toString();
  const request = `${queryString}#${retryCount}`;
  const loading = status === "loading" || (Boolean(token) && results?.request !== request);
  const listings = loading ? [] : results?.listings ?? [];
  const error = loading ? "" : token ? results?.error ?? "" : "Your session has ended. Sign in again to browse books.";

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    fetchJson<{ listings: Listing[] }>(`${apiUrl}/api/listings?${queryString}`, withBearer(token, { signal: controller.signal }))
      .then((payload) => {
        if (!controller.signal.aborted) setResults({ request, listings: payload.listings, error: "" });
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setResults({ request, listings: [], error: requestError instanceof Error ? requestError.message : "Unable to load listings." });
      });
    return () => controller.abort();
  }, [token, queryString, request]);

  function clearAll() {
    window.history.replaceState(null, "", "/browse");
    // Remounts the text fields so anything typed but not yet applied is dropped too.
    setClearCount((count) => count + 1);
  }

  return (
    <PageShell active="Browse">
      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="text-3xl font-bold">Browse books</h1>
        <div className="mt-5">
          <label className="label">Course code, title, or keyword
            <DebouncedInput key={clearCount} type="search" maxLength={100} value={valueOf("q")} onCommit={(q) => setSearch({ q })} placeholder="CSC202 or Calculus" />
          </label>
        </div>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[250px_1fr]">
          <div>
            <button type="button" aria-expanded={filtersOpen} aria-controls="filters" onClick={() => setFiltersOpen((open) => !open)} className="btn btn-secondary w-full lg:hidden">
              {filtersOpen ? "Hide filters" : activeFilters.length ? `Filters (${activeFilters.length} active)` : "Filters"}
            </button>
            <section id="filters" aria-label="Filters" className={`panel mt-3 space-y-4 p-4 lg:mt-0 lg:block ${filtersOpen ? "" : "hidden"}`}>
              <h2 className="hidden text-lg font-bold lg:block">Filters</h2>
              <label className="label">Course code
                <DebouncedInput key={clearCount} maxLength={30} value={valueOf("courseCode")} onCommit={(value) => setSearch({ courseCode: value.toUpperCase() })} placeholder="CSC202" />
              </label>
              <label className="label">Campus
                <CampusSelect value={valueOf("campus")} placeholder="All campuses" onChange={(campus) => setSearch({ campus })} />
              </label>
              <label className="label">Condition
                <select value={valueOf("condition")} onChange={(event) => setSearch({ condition: event.target.value })}><option value="">Any condition</option><option>Like New</option><option>Good</option><option>Acceptable</option><option>Worn</option></select>
              </label>
              <label className="label">Offered for
                <select value={valueOf("isTrade")} onChange={(event) => setSearch({ isTrade: event.target.value })}><option value="">Sale or exchange</option><option value="false">Sale</option><option value="true">Exchange</option></select>
              </label>
              <label className="label">Type of book
                <select value={valueOf("category")} onChange={(event) => setSearch({ category: event.target.value })}><option value="">All types</option><option>Textbook</option><option>Bible</option><option>Comic Book</option><option>Manga</option></select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="label">Min price
                  <DebouncedInput key={clearCount} type="number" min="0" inputMode="decimal" value={valueOf("minPrice")} onCommit={(minPrice) => setSearch({ minPrice })} placeholder="R" />
                </label>
                <label className="label">Max price
                  <DebouncedInput key={clearCount} type="number" min="0" inputMode="decimal" value={valueOf("maxPrice")} onCommit={(maxPrice) => setSearch({ maxPrice })} placeholder="R" />
                </label>
              </div>
            </section>
          </div>

          <section aria-label="Results" className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p role="status" className="text-lg font-semibold">{loading ? "Loading books..." : error ? "Books could not be loaded" : `${listings.length} ${listings.length === 1 ? "book" : "books"}`}</p>
              <label className="flex items-center gap-2 text-[15px] font-semibold">Sort
                <select value={valueOf("sort") || "newest"} onChange={(event) => setSearch({ sort: event.target.value === "newest" ? "" : event.target.value })} className="field !mt-0 !w-auto">
                  <option value="newest">Newest first</option><option value="price_asc">Lowest price</option><option value="price_desc">Highest price</option>
                </select>
              </label>
            </div>

            {activeFilters.length > 0 && (
              <ul className="mt-4 flex flex-wrap items-center gap-2" aria-label="Active filters">
                {activeFilters.map((key) => (
                  <li key={key}>
                    <button type="button" onClick={() => setSearch({ [key]: "" })} aria-label={`Remove filter: ${filterLabel(key, valueOf(key))}`} className="flex min-h-10 items-center gap-2 rounded-md bg-tint px-3 text-[15px] font-semibold hover:bg-line">
                      {filterLabel(key, valueOf(key))}<span aria-hidden="true" className="text-lg leading-none">×</span>
                    </button>
                  </li>
                ))}
                <li><button type="button" onClick={clearAll} className="link min-h-10 px-2 text-[15px]">Clear all</button></li>
              </ul>
            )}

            {loading ? <ListingGridSkeleton className={gridClass} /> : error ? (
              <div role="alert" className="notice notice-caution mt-5 flex flex-wrap items-center justify-between gap-4">
                <span>{error}</span>
                {token ? <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn btn-secondary">Try again</button> : <Link href="/login" className="btn btn-secondary">Sign in</Link>}
              </div>
            ) : listings.length ? (
              <div className={gridClass}>{listings.map((listing) => <ListingCard key={listing.id} listing={listing} />)}</div>
            ) : (
              <div className="panel mt-5 p-6 sm:p-8">
                <h2 className="text-lg font-bold">No books match this search</h2>
                <p className="mt-1 text-muted">Check the course code, or widen your search.</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button type="button" onClick={clearAll} className="btn btn-primary">Show all books</button>
                  <Link href="/sell" className="btn btn-secondary">List a book</Link>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </PageShell>
  );
}

type DebouncedInputProps = Omit<React.ComponentProps<"input">, "value" | "onChange"> & { value: string; onCommit: (value: string) => void };

/** Text field that applies its value shortly after typing stops, and follows outside changes. */
function DebouncedInput({ value, onCommit, ...props }: DebouncedInputProps) {
  const [draft, setDraft] = useState(value);
  const [seenValue, setSeenValue] = useState(value);
  const [timer, setTimer] = useState<number>();

  if (value !== seenValue) {
    setSeenValue(value);
    if (timer === undefined) setDraft(value);
  }

  useEffect(() => () => window.clearTimeout(timer), [timer]);

  return (
    <input
      {...props}
      value={draft}
      onChange={(event) => {
        const next = event.target.value;
        setDraft(next);
        window.clearTimeout(timer);
        setTimer(window.setTimeout(() => { setTimer(undefined); onCommit(next); }, 300));
      }}
    />
  );
}
