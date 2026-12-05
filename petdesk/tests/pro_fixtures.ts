// Gumroad mock for Pet Desk PRO (prices from pricing.json — Enterprise · Agency $249/month or $2,490/year since 5 Dec 2026 — NO free trial). The Gumroad Pro product does
// not exist yet (Manager/Marc will create it): the product id below is a placeholder used only in tests.
import { fixtures as starterFixtures, STARTER_PID } from "./fixtures.ts";
import pricing from "../supabase/functions/petdesk/pricing.json" with { type: "json" };
export const PRO_PID = "TEST_PRO_PRODUCT_ID==";
const day = 86400e3;
const pro = (over: Record<string, unknown>) => ({
  seller_id: "TESTSELLER", product_id: PRO_PID, product_name: "PetPolicyCheck Pro · Enterprise · Agency", email: "agency@example.com",
  price: pricing.enterprise.monthly * 100, currency: "usd", recurrence: "monthly", sale_id: "SALE-" + Math.random().toString(36).slice(2, 8),
  subscription_id: "SUB-" + Math.random().toString(36).slice(2, 8), refunded: false, disputed: false, chargebacked: false,
  subscription_ended_at: null, subscription_cancelled_at: null, subscription_failed_at: null, ...over,
});
export const PK = {
  monthly: "PROMONTH-AAAA1111-BBBB2222-DDDD0001", yearly: "PROYEAR0-AAAA1111-BBBB2222-DDDD0002",
  cancelling: "PROCANCL-AAAA1111-BBBB2222-DDDD0003", expired: "PROEXPRD-AAAA1111-BBBB2222-DDDD0004",
  failed: "PROFAILD-AAAA1111-BBBB2222-DDDD0005", refunded: "PROREFND-AAAA1111-BBBB2222-DDDD0006",
  chargeback: "PROCHBK0-AAAA1111-BBBB2222-DDDD0007", second: "PROSECND-AAAA1111-BBBB2222-DDDD0008",
};
export function proFixtures(now = Date.now()) {
  const iso = (ms: number) => new Date(ms).toISOString();
  return {
    ...starterFixtures(now),
    [PK.monthly]: pro({ sale_timestamp: iso(now - 3 * day) }),                                   // day 3: must be ACTIVE (no trial)
    [PK.yearly]: pro({ sale_timestamp: iso(now - 40 * day), recurrence: "yearly", price: pricing.enterprise.yearly * 100 }),
    [PK.cancelling]: pro({ sale_timestamp: iso(now - 20 * day), subscription_cancelled_at: iso(now + 10 * day) }),
    [PK.expired]: pro({ sale_timestamp: iso(now - 70 * day), subscription_ended_at: iso(now - 2 * day) }),
    [PK.failed]: pro({ sale_timestamp: iso(now - 70 * day), subscription_failed_at: iso(now - 1 * day) }),
    [PK.refunded]: pro({ sale_timestamp: iso(now - 3 * day), refunded: true }),
    [PK.chargeback]: pro({ sale_timestamp: iso(now - 9 * day), chargebacked: true }),
    [PK.second]: pro({ sale_timestamp: iso(now - 5 * day), email: "other-agency@example.com" }),
  } as Record<string, any>;
}
export { STARTER_PID };
