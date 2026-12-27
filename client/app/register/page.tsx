import { AccountShell } from "@/components/MarketplaceChrome";
import { AuthForm } from "@/components/AuthForm";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string | string[] }> }) {
  const { callbackUrl } = await searchParams;
  return (
    <AccountShell backHref="/" backLabel="Back to home">
      <h1 className="text-3xl font-bold">Create your account</h1>
      <p className="mt-2 leading-7 text-muted">For TUT students only. Your contact details stay private unless you choose to share them.</p>
      <AuthForm mode="register" callbackUrl={typeof callbackUrl === "string" ? callbackUrl : undefined} />
    </AccountShell>
  );
}
