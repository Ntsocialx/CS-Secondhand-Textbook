export function ContactSharingChoice({ checked, onChange, hint }: { checked: boolean; onChange: (checked: boolean) => void; hint: string }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>
        Allow my email and WhatsApp/phone details to be shown to verified campus buyers. (Optional)
        <span className="hint !mt-1">{hint}</span>
      </span>
    </label>
  );
}
