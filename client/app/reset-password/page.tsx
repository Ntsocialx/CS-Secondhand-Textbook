import type { Metadata } from "next";
import { AccountShell } from "@/components/MarketplaceChrome";
import { ResetPasswordForm } from "./ResetPasswordForm";

export const metadata: Metadata = {
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return <AccountShell backHref="/login" backLabel="Back to sign in"><ResetPasswordForm /></AccountShell>;
}
