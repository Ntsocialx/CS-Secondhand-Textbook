"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { fetchJson } from "@/lib/api";

export function ResetPasswordForm() {
  const tokenRef = useRef("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const resetToken = new URLSearchParams(window.location.search).get("token") ?? "";
    tokenRef.current = resetToken;
    window.history.replaceState({}, document.title, window.location.pathname);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!tokenRef.current) {
      setError("This reset link is invalid or expired. Request a new link.");
      return;
    }
    if (password.length < 8 || password.length > 128) {
      setError("Choose a password between 8 and 128 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const result = await fetchJson<{ message: string }>("/api/auth/password-reset/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: tokenRef.current, password }),
      });
      setMessage(result.message);
      tokenRef.current = "";
      setPassword("");
      setConfirmPassword("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to update the password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1 className="text-3xl font-bold">Choose a new password</h1>
      <p className="mt-2 leading-7 text-muted">Reset links expire after 30 minutes and can be used once.</p>
      <form onSubmit={submit} className="panel mt-6 space-y-5 p-5 sm:p-6">
        <label className="label">New password
          <input required minLength={8} maxLength={128} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" />
        </label>
        <label className="label">Confirm new password
          <input required minLength={8} maxLength={128} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter it again" />
        </label>
        {error && <p role="alert" className="notice notice-caution">{error}</p>}
        {message && <p role="status" className="notice notice-success">{message}</p>}
        {message ? <Link href="/login" className="btn btn-primary w-full">Sign in</Link> : <button disabled={busy} className="btn btn-primary w-full">{busy ? "Updating..." : "Update password"}</button>}
      </form>
    </section>
  );
}
