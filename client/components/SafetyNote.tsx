export function SafetyNote({ exchange = false }: { exchange?: boolean }) {
  return (
    <div className="notice notice-caution">
      <p className="font-bold">Meet safely</p>
      <p className="mt-1">Meet in a public place on campus during daylight and tell someone where you are going. Inspect {exchange ? "both books" : "the book"} before you agree.</p>
    </div>
  );
}
