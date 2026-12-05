// TEST DATA ONLY — NOT REAL FARES. Built on the documented Aviasales Data API response shapes
// (v3/prices_for_dates + v2/prices/month-matrix, support.travelpayouts.com "Aviasales Data API").
// Used by the local preview and the tests while no TRAVELPAYOUTS_TOKEN is available. Never deployed.
export const FIXTURE_LABEL = "TEST DATA — sample in the documented API format, not real fares";
export const FX_DATE = "2027-01-15";
export function flightsFixture(now = new Date()) {
  const ago = (min: number) => new Date(now.getTime() - min * 60_000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const row = (airline: string, fn: string, price: number, dep: string, extra: Record<string, unknown> = {}) => ({
    origin: "NYC", destination: "PAR", origin_airport: "JFK", destination_airport: "CDG", price, airline, flight_number: fn,
    departure_at: `${FX_DATE}T${dep}:00-05:00`, transfers: 0, return_transfers: 0, duration: 445, duration_to: 445, duration_back: 0,
    link: `/search/JFK1501CDG1?t=${airline}${fn}_fixture&search_date=05122026&expected_price_currency=usd`, ...extra });
  return {
    label: FIXTURE_LABEL,
    prices_for_dates: { success: true, currency: "usd", data: [
      row("XQ", "1001", 389, "21:30"),                                      // airline not in PCC dataset -> hidden
      row("B6", "1417", 421, "18:45", { found_at: ago(42) }),               // found_at given -> "42 min ago"
      row("VS", "0025", 455, "19:10", { found_at: ago(90) }),               // Virgin Atlantic: pet service unavailable -> hidden
      row("AF", "0007", 512, "17:30"),                                      // found_at from month-matrix -> "6 h ago"
      row("DL", "0264", 538, "22:05", { transfers: 1, duration_to: 610 }),  // no found_at anywhere -> "within 48 h"
      row("LH", "0401", 604, "16:50", { found_at: ago(60 * 26) }),          // 1 day ago
    ], error: null },
    month_matrix: { success: true, data: [
      { show_to_affiliates: true, trip_class: 0, origin: "NYC", destination: "PAR", depart_date: FX_DATE, return_date: "", number_of_changes: 0, value: 512, found_at: ago(6 * 60), distance: 5834, actual: true },
      // nearby days (±3) for the nearest-recorded-fares block; 2027-01-19 is +4 days -> excluded
      { show_to_affiliates: true, trip_class: 0, origin: "NYC", destination: "PAR", depart_date: "2027-01-13", return_date: "", number_of_changes: 1, value: 466, found_at: ago(60 * 30), distance: 5834, actual: true },
      { show_to_affiliates: true, trip_class: 0, origin: "NYC", destination: "PAR", depart_date: "2027-01-16", return_date: "", number_of_changes: 0, value: 479, found_at: ago(60 * 3), distance: 5834, actual: true },
      { show_to_affiliates: true, trip_class: 0, origin: "NYC", destination: "PAR", depart_date: "2027-01-18", return_date: "", number_of_changes: 1, value: 452, found_at: ago(60 * 50), distance: 5834, actual: true },
      { show_to_affiliates: true, trip_class: 0, origin: "NYC", destination: "PAR", depart_date: "2027-01-19", return_date: "", number_of_changes: 0, value: 401, found_at: ago(60 * 5), distance: 5834, actual: true },
    ] },
  };
}
