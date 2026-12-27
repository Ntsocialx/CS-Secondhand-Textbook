"use client";

import { useRef } from "react";
import type { ReactNode, RefObject } from "react";

type ConsentModalProps = {
  accepted: boolean;
  userAgreement: boolean;
  onAcceptedChange: (value: boolean) => void;
  onUserAgreementChange: (value: boolean) => void;
};

export function ConsentModal({
  accepted,
  userAgreement,
  onAcceptedChange,
  onUserAgreementChange,
}: ConsentModalProps) {
  const privacyDialog = useRef<HTMLDialogElement>(null);
  const agreementDialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <fieldset className="border-t border-line pt-5">
        <legend className="sr-only">Privacy and agreement</legend>
        <div className="space-y-4">
          <label className="check">
            <input type="checkbox" checked={accepted} onChange={(event) => onAcceptedChange(event.target.checked)} />
            <span>I agree to the <button type="button" onClick={() => privacyDialog.current?.showModal()} className="link">POPIA data notice</button>.</span>
          </label>
          <label className="check">
            <input type="checkbox" checked={userAgreement} onChange={(event) => onUserAgreementChange(event.target.checked)} />
            <span>I accept the <button type="button" onClick={() => agreementDialog.current?.showModal()} className="link">User Agreement and Terms</button>.</span>
          </label>
        </div>
      </fieldset>

      <NoticeDialog dialogRef={privacyDialog} titleId="consent-title" title="POPIA data notice">
        <p>Campus Exchange processes only the information needed to connect verified students for peer-to-peer textbook transactions. You can withdraw consent at any time by contacting the platform administrator.</p>
        <label className="check mt-5 font-semibold">
          <input type="checkbox" checked={accepted} onChange={(event) => onAcceptedChange(event.target.checked)} />
          <span>I consent to Campus Exchange processing my student email, phone number, and textbook listings strictly for campus transactions.</span>
        </label>
        <p className="mt-5 text-[15px] text-muted">Consent version 1.0. Recorded securely with the date and time.</p>
      </NoticeDialog>

      <NoticeDialog dialogRef={agreementDialog} titleId="agreement-title" title="User Agreement">
        <p>By using Campus Exchange, you agree to the following terms:</p>
        <ol className="mt-3 list-decimal space-y-2 pl-6">
          <li>You must be a verified student of an approved university.</li>
          <li>You agree to only list textbooks in a truthful and accurate condition.</li>
          <li>You agree to meet buyers/sellers in public, safe campus areas.</li>
          <li>Campus Exchange is a platform for connection; we are not responsible for the actual transaction of cash or books.</li>
          <li>You will not use the platform for harassment or commercial reselling of textbooks.</li>
        </ol>
        <label className="check mt-5 font-semibold">
          <input type="checkbox" checked={userAgreement} onChange={(event) => onUserAgreementChange(event.target.checked)} />
          <span>I have read and agree to the User Agreement and Terms of Service.</span>
        </label>
      </NoticeDialog>
    </>
  );
}

/** The native dialog keeps focus inside, closes on Escape, and returns focus afterwards. */
function NoticeDialog({ dialogRef, titleId, title, children }: { dialogRef: RefObject<HTMLDialogElement | null>; titleId: string; title: string; children: ReactNode }) {
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-[560px] overflow-y-auto rounded-md bg-white p-0 text-ink backdrop:bg-ink/70"
    >
      <div className="p-5 leading-7 sm:p-7">
        <h2 id={titleId} className="mb-3 text-2xl font-bold">{title}</h2>
        {children}
        <button type="button" onClick={() => dialogRef.current?.close()} className="btn btn-primary mt-6 w-full">Done</button>
      </div>
    </dialog>
  );
}
