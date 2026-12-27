"use client";

import { useState } from "react";

export type PaymentInstructions = {
  fee: string;
  periodDays: number;
  accountHolder: string;
  bank: string;
  accountNumber: string;
  accountType: string;
};

export function PaymentDetails({ instructions, listingId }: { instructions: PaymentInstructions; listingId: string }) {
  const reference = `CE-${listingId}`;
  const rows = [
    ["Amount", `R${instructions.fee} for ${instructions.periodDays} days`],
    ["Account holder", instructions.accountHolder],
    ["Bank", instructions.bank],
    ["Account type", instructions.accountType],
  ];
  return (
    <dl className="grid gap-x-6 gap-y-3 rounded-md bg-page p-4 sm:grid-cols-2">
      {rows.map(([term, value]) => (
        <div key={term}><dt className="text-[15px] text-muted">{term}</dt><dd className="font-semibold">{value}</dd></div>
      ))}
      <CopyRow term="Account number" value={instructions.accountNumber} />
      <CopyRow term="Payment reference" value={reference} />
    </dl>
  );
}

function CopyRow({ term, value }: { term: string; value: string }) {
  const [result, setResult] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setResult("Copied");
    } catch {
      setResult("Select the text to copy it");
    }
  }

  return (
    <div>
      <dt className="text-[15px] text-muted">{term}</dt>
      <dd className="flex flex-wrap items-center gap-x-3">
        <span className="font-semibold">{value}</span>
        <button type="button" onClick={() => void copy()} aria-label={`Copy ${term.toLowerCase()}`} className="link min-h-8 text-[15px]">Copy</button>
        <span role="status" className="text-sm text-available">{result}</span>
      </dd>
    </div>
  );
}
