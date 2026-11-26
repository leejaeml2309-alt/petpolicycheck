// Decode a QR code from a PNG screenshot (test helper only; not shipped). deno run -A tests/local/qr_decode.ts file.png
import jsQR from "npm:jsqr@1.4.0";
import { PNG } from "npm:pngjs@7.0.0";
import { Buffer } from "node:buffer";
const png = PNG.sync.read(Buffer.from(await Deno.readFile(Deno.args[0])));
const r = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
console.log(r ? r.data : "NO_QR");
