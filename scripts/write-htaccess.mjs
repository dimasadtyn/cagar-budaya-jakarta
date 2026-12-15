// server/.htaccess → out/.htaccess, jalurnya diberi awalan subfolder dari NEXT_PUBLIC_SITE_URL.
import { readFileSync, writeFileSync } from "node:fs";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
const awalan = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://dinaskebudayaan.jakarta.go.id").pathname.replace(
  /\/$/,
  "",
);

const isi = readFileSync("server/.htaccess", "utf8")
  .replace(/^ErrorDocument 404 \//m, `ErrorDocument 404 ${awalan}/`)
  .replace("m#^/_next/static/#", `m#^${awalan}/_next/static/#`);

writeFileSync("out/.htaccess", isi);
console.log(`write-htaccess: out/.htaccess${awalan ? ` dengan awalan ${awalan}` : ""}`);
