import { AccountShell } from "@/components/MarketplaceChrome";
import { AuthForm } from "@/components/AuthForm";

const adminLoginUrl = process.env.NEXT_PUBLIC_ADMIN_APP_URL ?? "http://localhost:3001";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string | string[] }> }) {
  const { callbackUrl } = await searchParams;
  return (
    <AccountShell backHref="/" backLabel="Back to home">
      <h1 className="text-3xl font-bold">Sign in</h1>
      <p className="mt-2 leading-7 text-muted">Use your student account to browse, sell, and swap books.</p>
      <AuthForm mode="login" callbackUrl={typeof callbackUrl === "string" ? callbackUrl : undefined} />
      <p className="mt-6 text-[15px] text-muted">Administrator? <a href={adminLoginUrl} className="link">Go to admin sign-in</a></p>
    </AccountShell>
  );
}
