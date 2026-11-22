// After `vite build`: write dist/p/<slug>/index.html for every prospect, with its own
// title and link-preview tags (LinkedIn, WhatsApp, Slack read these) and noindex.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const SITE = "https://arcane-infrastructure.com";
const base = readFileSync("dist/index.html", "utf8");
const { prospects } = JSON.parse(readFileSync("src/prospects.json", "utf8"));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

for (const p of prospects) {
  const pilot = p.pilotSite ?? p.sites[0];
  const pilotIn = p.pilotIn ?? pilot;
  const sk = p.lang === "sk";
  const title = sk ? `${p.company}: audit prevádzky ${pilotIn} zadarmo` : `${p.company}: free audit of the ${pilot} site`;
  const desc = sk
    ? `Pripravené pre ${p.contact}. Register vyhradených technických zariadení, revízie po termíne a chýbajúce doklady do 10 pracovných dní.`
    : `Prepared for ${p.contact}. Register of regulated equipment, overdue inspections and missing records within 10 working days.`;
  const url = `${SITE}/p/${p.slug}`;
  const meta = [
    `<meta name="robots" content="noindex, nofollow" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:image" content="${SITE}/og.png" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join("\n    ");
  const html = base
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>\n    ${meta}`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${esc(desc)}$2`)
    .replace('<html lang="sk">', `<html lang="${p.lang}">`);
  mkdirSync(`dist/p/${p.slug}`, { recursive: true });
  writeFileSync(`dist/p/${p.slug}/index.html`, html);
}
console.log(`prospect pages: ${prospects.length}`);
