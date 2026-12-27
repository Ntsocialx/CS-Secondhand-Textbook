"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { PageShell, PageStatus } from "@/components/MarketplaceChrome";
import { fetchJson, withBearer } from "@/lib/api";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

type ExchangeRequest = {
  id: string;
  listingId: string;
  listingTitle: string;
  offeredBookTitle: string;
  offeredBookCourse: string;
  status: string;
  createdAt: string;
};

export default function ExchangeConfirmationPage() {
  return <Suspense fallback={<PageStatus>Checking your request...</PageStatus>}><ExchangeConfirmationContent /></Suspense>;
}

function ExchangeConfirmationContent() {
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const id = searchParams.get("id");
  const [exchange, setExchange] = useState<ExchangeRequest | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = session?.user.accessToken;
    if (status === "loading") return;
    if (!id || !token) {
      return;
    }
    let cancelled = false;
    fetchJson<{ outgoing: ExchangeRequest[] }>(`${apiUrl}/api/my-exchanges`, withBearer(token))
      .then(({ outgoing }) => {
        if (cancelled) return;
        const ownRequest = outgoing.find((item) => item.id === id);
        if (!ownRequest) setError("Exchange request not found in your account.");
        else setExchange(ownRequest);
      })
      .catch((requestError: unknown) => {
        if (!cancelled) setError(requestError instanceof Error ? requestError.message : "Unable to confirm your exchange request.");
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, session?.user.accessToken, status]);

  const checking = status === "loading" || (Boolean(id && session?.user.accessToken) && loading);

  return (
    <PageShell active="Exchanges">
      <main className="mx-auto w-full max-w-[640px] flex-1 px-4 py-10 sm:px-6 sm:py-14">
        {checking ? <p role="status" className="text-muted">Checking your request...</p> : (
          <>
            {error ? <><h1 className="text-3xl font-bold">Request could not be confirmed</h1><p role="alert" className="notice notice-caution mt-4">{error}</p></>
              : exchange ? <>
                <h1 className="text-3xl font-bold">Exchange request sent</h1>
                <p role="status" className="mt-3 text-lg leading-8">You offered <b>{exchange.offeredBookTitle}</b> ({exchange.offeredBookCourse}) for <b>{exchange.listingTitle}</b>.</p>
                <p className="mt-4 leading-7 text-muted">The owner can accept or decline. Check Exchanges for their answer, then meet in a public place on campus during daylight.</p>
              </> : <><h1 className="text-3xl font-bold">Exchange request not found</h1><p className="mt-3 text-muted">Open Exchanges to see the requests you have sent.</p></>}
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/exchange" className="btn btn-primary">View exchanges</Link>
              <Link href={exchange ? `/books/${exchange.listingId}` : "/browse"} className="btn btn-secondary">{exchange ? "Back to the book" : "Browse books"}</Link>
            </div>
          </>
        )}
      </main>
    </PageShell>
  );
}
