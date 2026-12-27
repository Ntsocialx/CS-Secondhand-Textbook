import Image from "next/image";
import Link from "next/link";
import { campusLabel } from "@/lib/campuses";
import { priceLabel, type Listing } from "@/lib/listings";

const spineColors: Record<string, string> = {
  Textbook: "bg-action",
  "Comic Book": "bg-ink",
  Bible: "bg-available",
  Manga: "bg-plum",
};

export function spineColor(category: string) {
  return spineColors[category] ?? "bg-ink";
}

/** A book spine carrying the course code. Fills its parent. */
export function BookSpine({ listing, large = false }: { listing: Pick<Listing, "category" | "courseCode">; large?: boolean }) {
  const isLong = listing.courseCode.length > 9;
  const size = large ? (isLong ? "text-4xl" : "text-7xl") : isLong ? "text-lg" : "text-[28px]";
  return (
    <span className={`flex h-full w-full items-center justify-center overflow-hidden py-2 text-white ${spineColor(listing.category)}`}>
      <span className={`spine-text condensed leading-none ${size}`}>{listing.courseCode}</span>
    </span>
  );
}

export function ListingCard({ listing }: { listing: Listing }) {
  return (
    <Link href={`/books/${listing.id}`} className="panel group flex h-[184px] overflow-hidden hover:border-ink">
      {listing.imageUrl ? (
        <>
          <span className="w-12 shrink-0"><BookSpine listing={listing} /></span>
          <span className="relative w-[104px] shrink-0 bg-tint sm:w-[120px]">
            <Image src={listing.imageUrl} alt="" fill unoptimized className="object-cover" />
          </span>
        </>
      ) : (
        <span className="w-24 shrink-0"><BookSpine listing={listing} /></span>
      )}
      <span className="flex min-w-0 flex-1 flex-col p-4">
        <h3 className="line-clamp-3 text-[17px] font-semibold leading-[1.3] group-hover:underline group-hover:underline-offset-2">{listing.title}</h3>
        <span className="mt-1.5 truncate text-[15px] text-muted">{listing.category}, {listing.condition.toLowerCase()}</span>
        <span className="truncate text-[15px] text-muted">{campusLabel(listing.campus)}</span>
        <span className={`condensed mt-auto truncate text-2xl leading-none ${listing.isTrade ? "text-available" : ""}`}>{priceLabel(listing)}</span>
      </span>
    </Link>
  );
}

export function ListingGridSkeleton({ className }: { className: string }) {
  return (
    <div role="status" aria-label="Loading books" className={className}>
      {[1, 2, 3, 4].map((item) => (
        <div key={item} className="panel flex h-[184px] animate-pulse overflow-hidden">
          <div className="w-24 bg-line" />
          <div className="flex-1 space-y-3 p-4"><div className="h-4 w-4/5 bg-line" /><div className="h-4 w-1/2 bg-line" /></div>
        </div>
      ))}
    </div>
  );
}
