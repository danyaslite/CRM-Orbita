import { createHash } from "node:crypto";
import { build } from "esbuild";
import fs from "node:fs";
import QRCode from "qrcode";
import { formOrigin } from "./intake.js";
const assets = {
  "/request-code.png": [
    "image/png",
    (
      await QRCode.toBuffer(formOrigin, {
        width: 640,
        margin: 4,
        errorCorrectionLevel: "M",
        color: { dark: "#171f4d", light: "#FFFFFF" },
      })
    ).toString("base64"),
  ],
};
for (const i of [12, 47, 11, 32, 53])
  assets["/" + i + ".jpg"] = [
    "image/jpeg",
    fs.readFileSync("public/" + i + ".jpg", "base64"),
  ];
for (const s of ["cyrillic", "latin"])
  assets["/" + s + ".woff2"] = [
    "font/woff2",
    fs.readFileSync(
      "node_modules/@fontsource-variable/inter/files/inter-" +
        s +
        "-wght-normal.woff2",
      "base64",
    ),
  ];
const result = await build({
  entryPoints: ["app.jsx"],
  bundle: true,
  write: false,
  minify: true,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
});
export const html =
  "<!doctype html><html lang=\"ru\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\"><title>Орбита CRM — Продажи</title><link rel=\"icon\" href=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='11' fill='none' stroke='%23236857' stroke-width='8'/%3E%3C/svg%3E\"><style>" +
  fs.readFileSync("style.css", "utf8") +
  fs.readFileSync("social.css", "utf8") +
  fs.readFileSync("premium.css", "utf8") +
  fs.readFileSync("radar-premium.css", "utf8") +
  fs.readFileSync("palette.css", "utf8") +
  '</style></head><body><div id="root"></div><script>' +
  result.outputFiles[0].text.replaceAll("</script", "<\\/script") +
  "</script></body></html>";
const applyPage=fs.readFileSync("apply.html","utf8");
const scriptHashes=[html,applyPage].map(page=>{
  const script=page.match(/<script>([\s\S]+?)<\/script>/)[1].replace(/\r\n?/g,"\n");
  return "'sha256-"+createHash("sha256").update(script).digest("base64")+"'";
}).join(" ");
fs.mkdirSync("dist/server", { recursive: true });

fs.cpSync("drizzle", "dist/drizzle", { recursive: true });
await build({
  entryPoints: ["worker.js"],
  bundle: true,
  platform: "browser",
  format: "esm",
  outfile: "dist/server/index.js",
  banner: {
    js:
      "const html=" +
      JSON.stringify(html) +
      ", applyHtml=" +
      JSON.stringify(applyPage) +
      ", allowedScripts="+JSON.stringify(scriptHashes)+
      ", assets=" +
      JSON.stringify(assets) +
      ";",
  },
});
