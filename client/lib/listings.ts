export type Listing = {
  id: string;
  title: string;
  courseCode: string;
  price: string | null;
  condition: "Like New" | "Good" | "Acceptable" | "Worn";
  description: string;
  campus: string;
  imageUrl: string | null;
  status: "ACTIVE" | "SOLD" | "PENDING_PAYMENT" | "PENDING_PAYMENT_REVIEW" | "PENDING_CONTENT_REVIEW" | "REJECTED" | "EXPIRED" | "WITHDRAWN";
  createdAt: string;
  paymentStatus?: "DUE" | "SUBMITTED" | "VERIFIED" | "REJECTED";
  moderationStatus?: "PENDING" | "APPROVED" | "REJECTED";
  paymentReviewReason?: string | null;
  moderationReviewReason?: string | null;
  expiresAt?: string | null;
  userId?: string;
  category: string;
  isTrade: boolean;
  tradeRequest?: string;
};

export function priceLabel(listing: Pick<Listing, "isTrade" | "price">) {
  if (listing.isTrade) return "For exchange";
  const amount = Number(listing.price);
  return `R ${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;
}
