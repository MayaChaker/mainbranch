import { createHash, timingSafeEqual } from "node:crypto";
import { errorResponse } from "@/lib/api";

// The news routes are called by .github/workflows/news-sync.yml. Only a caller
// that knows NEWS_SYNC_SECRET may run them, so strangers cannot make our
// server fetch feeds or spend money on Claude again and again.
// Returns an error response, or null when the call is allowed.
export function refuseWithoutSecret(request: Request): Response | null {
  const secret = process.env.NEWS_SYNC_SECRET;
  if (!secret) return errorResponse(503, "News sync is not set up.");

  const header = request.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ") || !sameSecret(header.slice("Bearer ".length), secret)) {
    return errorResponse(401, "Not allowed.");
  }
  return null;
}

// Compares in constant time, so the answer time does not leak how many
// characters of a guess were right. Hashing first gives equal lengths.
function sameSecret(a: string, b: string): boolean {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}
