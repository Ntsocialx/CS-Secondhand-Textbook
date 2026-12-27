/** Stored on listings created before individual campuses were offered. */
export const legacyCampus = "Tshwane University of Technology (TUT)";

export const tutCampuses = [
  "Pretoria West",
  "Arcadia",
  "Arts",
  "Soshanguve",
  "Ga-Rankuwa",
  "eMalahleni",
  "Mbombela",
  "Polokwane",
];

export function campusLabel(campus: string) {
  return campus === legacyCampus ? "TUT, campus not specified" : campus;
}

/** Keeps a previously saved value selectable, so editing never silently changes it. */
export function campusOptions(current = ""): string[] {
  const options = [...tutCampuses, legacyCampus];
  return current && !options.includes(current) ? [...options, current] : options;
}
