// MOCK of the Travelpayouts Data API v3 prices_for_dates (tests / local preview only, never deployed).
// Deterministic: for an origin/destination pair, about half of our airlines get a price; ~1 destination airport in 6 has no data.
import { SLUG_IATA } from "../supabase/functions/petdesk/seen_fares.ts";
function h(s: string) { let x = 2166136261; for (const c of s) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; } return x; }
export function seenMockFetch(): typeof fetch {
  return (async (u: string | URL | Request) => {
    const url = new URL(String(u instanceof Request ? u.url : u)); const o = url.searchParams.get("origin") || "", d = url.searchParams.get("destination") || "";
    const m = url.searchParams.get("departure_at") || "2027-02";
    if (h(o + d) % 6 === 0) return new Response(JSON.stringify({ success: true, data: [], currency: "usd" }));
    const data = Object.values(SLUG_IATA).filter((iata) => h(o + d + iata) % 2 === 0).map((iata) => {
      const k = h(iata + o + d), day = String(1 + (k % 27)).padStart(2, "0");
      return { airline: iata, price: 180 + (k % 1400), departure_at: m.slice(0, 7) + "-" + day + "T10:15:00+00:00", transfers: k % 3, origin_airport: o, destination_airport: d,
        flight_number: "100", link: "/search/" + o + day + "02" + d + "1?t=mock&search_date=1" + String(1 + (k % 5)) + "122026&expected_price=" + (180 + (k % 1400)) };
    });
    return new Response(JSON.stringify({ success: true, data, currency: "usd" }));
  }) as typeof fetch;
}
