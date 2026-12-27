"use client";

import Link from "next/link";
import Image from "next/image";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

const adminPortalUrl = process.env.NEXT_PUBLIC_ADMIN_APP_URL ?? "http://localhost:3001";

const navigation = [
  { label: "Browse", href: "/browse" },
  { label: "Sell", href: "/sell" },
  { label: "My Listings", href: "/listings" },
  { label: "Exchanges", href: "/exchange" },
];

export function Logo() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2 text-ink" aria-label="Campus Exchange home">
      {/* The logo file carries a wide margin and its own wordmark, so show only the symbol. */}
      <span className="relative block h-10 w-10 overflow-hidden" aria-hidden="true">
        <Image src="/campus-exchange-logo.jpg" alt="" width={212} height={212} priority className="absolute -left-[33px] -top-[20px] h-[106px] w-[106px] max-w-none" />
      </span>
      <span className="condensed text-[22px] leading-none">Campus Exchange</span>
    </Link>
  );
}

export function Header({ active = "" }: { active?: string }) {
  const { data: session, status } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const signedIn = status === "authenticated";
  const isAdmin = session?.user?.role === "ADMIN";

  useEffect(() => {
    if (!menuOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButton.current?.focus();
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  const account = status === "loading" ? null : signedIn ? (
    <>
      <Link href="/profile" aria-current={active === "Profile" ? "page" : undefined} onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center font-semibold hover:text-action-dark">
        {session?.user?.firstName ? `${session.user.firstName}’s profile` : "Profile"}
      </Link>
      <button type="button" onClick={() => void signOut({ callbackUrl: "/" })} className="btn btn-secondary">Sign out</button>
    </>
  ) : (
    <>
      <Link href="/login" onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center font-semibold hover:text-action-dark">Sign in</Link>
      <Link href="/register" onClick={() => setMenuOpen(false)} className="btn btn-primary">Create account</Link>
    </>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white">
      <div className="mx-auto flex h-16 max-w-[1160px] items-center gap-8 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Main" className="hidden items-stretch gap-6 self-stretch lg:flex">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} aria-current={active === item.label ? "page" : undefined} className="flex items-center border-b-[3px] border-transparent pt-[3px] font-medium hover:text-action-dark aria-[current=page]:border-action aria-[current=page]:font-semibold">
              {item.label}
            </Link>
          ))}
          {isAdmin && <a href={adminPortalUrl} className="flex items-center font-medium hover:text-action-dark">Admin portal</a>}
        </nav>
        <div className="ml-auto hidden items-center gap-5 lg:flex">{account}</div>
        <button ref={menuButton} type="button" aria-expanded={menuOpen} aria-controls="phone-menu" onClick={() => setMenuOpen((open) => !open)} className="btn btn-secondary ml-auto lg:hidden">
          {menuOpen ? "Close" : "Menu"}
        </button>
      </div>
      {menuOpen && (
        <div id="phone-menu" className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-white px-4 pb-5 sm:px-6 lg:hidden">
          <nav aria-label="Main">
            {navigation.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)} aria-current={active === item.label ? "page" : undefined} className="flex min-h-12 items-center border-b border-line text-lg font-medium aria-[current=page]:font-bold aria-[current=page]:text-action-dark">
                {item.label}
              </Link>
            ))}
            {isAdmin && <a href={adminPortalUrl} className="flex min-h-12 items-center border-b border-line text-lg font-medium">Admin portal</a>}
          </nav>
          <div className="mt-4 flex items-center justify-between gap-4">{account}</div>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-auto border-t border-line bg-white">
      <div className="mx-auto flex max-w-[1160px] flex-wrap items-start justify-between gap-6 px-4 py-8 sm:px-6">
        <div>
          <Logo />
          <p className="mt-3 max-w-[44ch] text-[15px] leading-6 text-muted">Secondhand books, passed between TUT students in person on campus.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6">
          <Link href="/browse" className="flex min-h-11 items-center font-medium hover:underline">Browse</Link>
          <Link href="/sell" className="flex min-h-11 items-center font-medium hover:underline">Sell</Link>
          <Link href="/policies" className="flex min-h-11 items-center font-medium hover:underline">Marketplace rules</Link>
        </nav>
      </div>
    </footer>
  );
}

export function PageShell({ active, children }: { active?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header active={active} />
      {children}
      <Footer />
    </div>
  );
}

/** Narrow page used for sign-in, registration, and password recovery. */
export function AccountShell({ backHref, backLabel, children }: { backHref: string; backLabel: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <Link href={backHref} className="link text-[15px]">{backLabel}</Link>
        </div>
      </header>
      <main className="flex flex-1 justify-center px-4 py-8 sm:px-6 sm:py-14">
        <div className="w-full max-w-[480px]">{children}</div>
      </main>
    </div>
  );
}

export function PageStatus({ children }: { children: ReactNode }) {
  return <main className="flex min-h-screen items-center justify-center px-4 text-muted"><p role="status">{children}</p></main>;
}
