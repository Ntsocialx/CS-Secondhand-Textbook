"use client";

import { useEffect, useState } from "react";

const COOKIE_NAME = "campus_exchange_cookie_consent";

export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setVisible(!document.cookie.split("; ").some((cookie) => cookie.startsWith(`${COOKIE_NAME}=`)));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function choose(value: "accepted" | "essential") {
    document.cookie = `${COOKIE_NAME}=${value}; Max-Age=31536000; Path=/; SameSite=Lax`;
    setVisible(false);
  }

  if (!visible) return null;
  return (
    <section aria-label="Cookie choice" className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-[860px] flex-col gap-4 rounded-md border border-ink bg-white p-4 shadow-[0_8px_30px_rgba(31,54,80,0.22)] sm:p-5 md:flex-row md:items-center">
      <div className="flex-1">
        <p className="font-bold">Choose your cookies</p>
        <p className="mt-1 text-[15px] leading-6 text-muted">
          Essential cookies keep you signed in and remember your preferences. Optional analytics cookies help us improve the campus book marketplace. We never sell personal information.
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-3">
        <button type="button" onClick={() => choose("essential")} className="btn btn-secondary">Essential only</button>
        <button type="button" onClick={() => choose("accepted")} className="btn btn-secondary">Accept all</button>
      </div>
    </section>
  );
}
