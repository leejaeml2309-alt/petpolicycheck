// Reads the Starter test key from the test key file for a local mock ONLY. Never print or commit its value.
const PATH = "/workspace/petdesk-starter-20261125/test-license-key.txt";
let k = ""; try { k = (await Deno.readTextFile(PATH)).trim().toUpperCase(); } catch { k = ""; }
export const K_STARTER = /^[A-Z0-9]{8}-[A-Z0-9]{8}-[A-Z0-9]{8}-[A-Z0-9]{8}$/.test(k) ? k : "";
