import { campusLabel, campusOptions } from "@/lib/campuses";

export function CampusSelect({ value, saved, placeholder, required, onChange }: {
  value: string;
  /** The stored value, kept selectable even if it is no longer offered. */
  saved?: string;
  placeholder: string;
  required?: boolean;
  onChange: (campus: string) => void;
}) {
  return (
    <select required={required} value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">{placeholder}</option>
      {campusOptions(saved ?? value).map((campus) => <option key={campus} value={campus}>{campusLabel(campus)}</option>)}
    </select>
  );
}
