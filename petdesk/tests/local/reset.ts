// LOCAL ONLY: empty the Pet Desk tables of petdesk_pro_local between tests (admin connection).
import postgres from "npm:postgres@3.4.5";
export async function resetDb(url = Deno.env.get("PETDESK_LOCAL_PG") || "postgres://postgres@localhost:54329/petdesk_pro_local") {
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  await sql`truncate petdesk_accounts, petdesk_gumroad_events restart identity cascade`;
  await sql.end();
}
