import { useEffect } from "react";
import data from "./prospects.json";
import type { Lang, Row, Status } from "./content";
import { EMAIL, ReadinessCheck, SplitFlapBoard, Statement } from "./App";
import { ToastStackProvider } from "./vendor/arc/toast-stack";
import { DitherGradient } from "./vendor/componentry/dither-gradient";
import type { BoardRow } from "./split-flap";

export type Industry = "vyroba" | "logistika" | "nehnutelnosti" | "zdravotnictvo";
export type Prospect = {
  slug: string; lang: Lang; company: string; contact: string; greeting: string; industry: Industry;
  sites: string[]; pilotSite?: string; pilotIn?: string; validUntil?: string; note?: string;
};

export function findProspect(path: string): Prospect | undefined {
  const m = path.match(/^\/p\/([^/]+)\/?$/);
  return m ? (data.prospects as Prospect[]).find((p) => p.slug === m[1]) : undefined;
}

// Typical regulated equipment per industry: [category letter, SK name, EN name].
// Z zdvíhacie, T tlakové, P plynové, E elektrické.
const EQUIP: Record<Industry, [string, string, string][]> = {
  vyroba: [
    ["Z", "Mostový žeriav 5 t", "Overhead crane 5 t"], ["T", "Vzdušník kompresora", "Compressor air receiver"],
    ["E", "Rozvádzač RH-2", "Switchboard RH-2"], ["P", "Plynová kotolňa", "Gas boiler room"],
    ["Z", "Vysokozdvižný vozík 3", "Forklift 3"], ["E", "Bleskozvod", "Lightning protection"],
    ["E", "Elektrická inštalácia, hala A", "Electrical installation, hall A"],
  ],
  logistika: [
    ["Z", "Vysokozdvižný vozík 7", "Forklift 7"], ["Z", "Regálový zakladač", "Stacker crane"],
    ["E", "Rozvádzač haly B", "Hall B switchboard"], ["P", "Plynové vykurovanie haly", "Hall gas heating"],
    ["Z", "Nakladacia plošina R2", "Dock leveller R2"], ["E", "Bleskozvod", "Lightning protection"],
    ["T", "Tlaková nádoba sprinklerov", "Sprinkler pressure vessel"],
  ],
  nehnutelnosti: [
    ["Z", "Osobný výťah A", "Passenger lift A"], ["P", "Plynová kotolňa", "Gas boiler room"],
    ["E", "Hlavný rozvádzač", "Main switchboard"], ["T", "Expanzná nádoba ÚK", "Heating expansion vessel"],
    ["Z", "Nákladný výťah", "Goods lift"], ["E", "Bleskozvod", "Lightning protection"],
    ["E", "Elektrická inštalácia, garáže", "Electrical installation, car park"],
  ],
  zdravotnictvo: [
    ["T", "Parný sterilizátor", "Steam steriliser"], ["T", "Vzdušník kompresorovej stanice", "Compressor station receiver"],
    ["E", "Rozvádzač JIS", "ICU switchboard"], ["Z", "Lôžkový výťah", "Bed lift"],
    ["P", "Plynová kotolňa", "Gas boiler room"], ["E", "Rozvádzač náhradného zdroja", "Backup power switchboard"],
    ["E", "Bleskozvod", "Lightning protection"],
  ],
};

// Same story as the homepage: three overdue, two due soon, one with no record, one fine.
const PLAN: { before: Status; days: number; next: number }[] = [
  { before: "late", days: -96, next: 365 }, { before: "late", days: -211, next: 730 },
  { before: "soon", days: 12, next: 365 }, { before: "nodoc", days: 0, next: 1460 },
  { before: "late", days: -38, next: 365 }, { before: "ok", days: 84, next: 84 },
  { before: "soon", days: 24, next: 1095 },
];

const fmt = (d: Date) => `${String(d.getDate()).padStart(2, "0")}. ${String(d.getMonth() + 1).padStart(2, "0")}. ${d.getFullYear()}`;
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000);
const siteCode = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase();

function buildRegister(p: Prospect) {
  const today = new Date();
  const eq = EQUIP[p.industry];
  const rows: Row[] = PLAN.map((pl, i) => {
    const site = p.sites[i % p.sites.length];
    const due = addDays(today, pl.days);
    return {
      code: `${siteCode(site)}-${eq[i][0]}-${String(3 + i * 7).padStart(3, "0")}`,
      site,
      due: pl.before === "nodoc" ? "—" : fmt(due),
      dueAfter: fmt(addDays(pl.before === "nodoc" ? today : due < today ? today : due, pl.next)),
      before: pl.before,
      after: "ok",
    };
  });
  const names = eq.map((e) => (p.lang === "sk" ? e[1] : e[2]));
  return { rows, names };
}

const T = {
  sk: {
    for: "Pripravené pre",
    private: "Súkromná stránka, nie je verejne dohľadateľná.",
    title: (pilotIn?: string) => (pilotIn ? `Prevádzku ${pilotIn} vám zauditujeme zadarmo.` : "Prvú prevádzku vám zauditujeme zadarmo."),
    lede: (n: number) =>
      `Zmapujeme všetky vyhradené technické zariadenia na jednej prevádzke, nájdeme revízie po termíne a chýbajúce doklady a postavíme z nich register. Ak budete chcieť, rovnako spravíme aj ${n > 1 ? `zvyšné ${n - 1 === 1 ? "jednu prevádzku" : n - 1 + " prevádzky"}` : "ďalšie pobočky"}.`,
    cta: "Chcem bezplatný audit",
    see: "Čo presne dostanete",
    valid: (d: string) => `Ponuka platí do ${d}.`,
    meta: (n: number) => `${n} ${n === 1 ? "prevádzka" : n < 5 ? "prevádzky" : "prevádzok"} · ukážka pred auditom a po ňom`,
    sample: "Ukážkové dáta, nie skutočný stav vašich zariadení.",
    termsTitle: "Čo dostanete",
    termsKind: "Pilotný audit",
    termsName: "Audit zhody VTZ",
    termsLead: "Rovnaký výstup, aký dostávajú platiaci klienti. Žiadna skrátená verzia.",
    terms: (pilot: string) => [
      ["Rozsah", `Prevádzka ${pilot}, všetky kategórie: elektrické, plynové, tlakové, zdvíhacie`],
      ["Výstup", "Register zariadení, zoznam revízií po termíne, chýbajúce doklady, plán nápravy s termínmi"],
      ["Od vás", "Revízne správy a zoznamy, ktoré už máte, v akejkoľvek forme. Fotky šanónov stačia."],
      ["Trvanie", "10 pracovných dní od odovzdania podkladov"],
      ["Cena", "0 €. Bez záväzku a bez automatického predĺženia."],
      ["Potom", "Ďalšie prevádzky a priebežnú evidenciu za fixnú cenu, iba ak budete chcieť"],
    ],
    boardTitle: (c: string) => `Najbližšie revízie · ${c}`,
    boardCaption: "Takto by vyzeral váš prehľad v Control Tower. Ukážkové dáta.",
    boardCols: ["Termín", "Zariadenie", "Prevádzka", "Stav"],
    boardState: { late: "MEŠKÁ", soon: "O 12 DNÍ", soon2: "O 24 DNÍ", nodoc: "CHÝBA", ok: "PLATNÁ" },
    stepsTitle: "Ako to prebehne",
    steps: [
      ["20 minút", "Krátky hovor", "Dohodneme, ktoré zariadenia a doklady sú na prevádzke a kto nám ich pošle."],
      ["1 deň", "Podklady", "Pošlete, čo máte: PDF, scany, Excel. Chýbajúce veci si vypýtame priamo od revíznych technikov."],
      ["10 dní", "Výpis zhody", "Dostanete register a správu pre vedenie. Prejdeme ju spolu, výsledok je váš."],
    ],
    finalTitle: "Stačí odpovedať na e-mail.",
    finalText: "Alebo kliknite nižšie a ozveme sa do jedného pracovného dňa.",
    subject: (c: string) => `Bezplatný audit – ${c}`,
    body: (p: Prospect, extra = "") => `Dobrý deň,\n\nmáme záujem o bezplatný audit prevádzky ${p.pilotIn ?? p.pilotSite ?? p.sites[0]}.\n${extra ? "\n" + extra + "\n" : ""}\nS pozdravom\n${p.contact}\n${p.company}`,
    sign: "Adam Benčič, Arcane",
    foot: "Údaje v tabuľkách sú ilustračné a nevychádzajú zo skutočného stavu zariadení vašej firmy.",
  },
  en: {
    for: "Prepared for",
    private: "Private page, not publicly listed.",
    title: (pilotIn?: string) => (pilotIn ? `We'll audit your site ${pilotIn} for free.` : "We'll audit your first site for free."),
    lede: (n: number) =>
      `We map every regulated asset on one site, find overdue inspections and missing records, and build a register from them. If you want, we then do the same for ${n > 1 ? `the other ${n - 1 === 1 ? "site" : n - 1 + " sites"}` : "your other locations"}.`,
    cta: "I want the free audit",
    see: "What you get",
    valid: (d: string) => `Offer valid until ${d}.`,
    meta: (n: number) => `${n} ${n === 1 ? "site" : "sites"} · sample before and after the audit`,
    sample: "Sample data, not the real state of your assets.",
    termsTitle: "What you get",
    termsKind: "Pilot audit",
    termsName: "Compliance audit",
    termsLead: "The same output paying clients receive. No cut-down version.",
    terms: (pilot: string) => [
      ["Scope", `${pilot} site, every category: electrical, gas, pressure, lifting`],
      ["Output", "Asset register, overdue inspections, missing records, remediation plan with dates"],
      ["From you", "Whatever inspection reports and lists you already have, in any form. Photos of binders are fine."],
      ["Duration", "10 working days from receiving the documents"],
      ["Price", "€0. No commitment and no automatic renewal."],
      ["After", "Other sites and ongoing tracking at a fixed price, only if you want them"],
    ],
    boardTitle: (c: string) => `Upcoming inspections · ${c}`,
    boardCaption: "What your overview would look like in Control Tower. Sample data.",
    boardCols: ["Due", "Asset", "Site", "Status"],
    boardState: { late: "OVERDUE", soon: "12 DAYS", soon2: "24 DAYS", nodoc: "NO RECORD", ok: "VALID" },
    stepsTitle: "How it works",
    steps: [
      ["20 minutes", "A short call", "We agree which assets and records the site has and who sends them to us."],
      ["1 day", "Documents", "Send what you have: PDFs, scans, spreadsheets. We request anything missing from the inspectors directly."],
      ["10 days", "Compliance statement", "You get the register and a report for management. We walk through it together and it's yours to keep."],
    ],
    finalTitle: "Just reply to the email.",
    finalText: "Or click below and we'll get back to you within one working day.",
    subject: (c: string) => `Free audit – ${c}`,
    body: (p: Prospect, extra = "") => `Hello,\n\nwe'd like the free audit of our site ${p.pilotIn ?? p.pilotSite ?? p.sites[0]}.\n${extra ? "\n" + extra + "\n" : ""}\nBest regards,\n${p.contact}\n${p.company}`,
    sign: "Adam Benčič, Arcane",
    foot: "Figures in the tables are illustrative and do not reflect the actual state of your company's assets.",
  },
};

export function ProspectPage({ p }: { p: Prospect }) {
  const t = T[p.lang];
  const pilot = p.pilotSite ?? p.sites[0];
  const { rows, names } = buildRegister(p);
  const mail = (extra = "") =>
    `mailto:${EMAIL}?subject=${encodeURIComponent(t.subject(p.company))}&body=${encodeURIComponent(t.body(p, extra))}`;

  useEffect(() => {
    document.documentElement.lang = p.lang;
    document.title = `${p.company} · Arcane`;
  }, [p]);

  // earliest date first, the asset with no record at the end
  const order = PLAN.map((pl, i) => ({ i, k: pl.before === "nodoc" ? 1e9 : pl.days })).sort((a, b) => a.k - b.k).map((x) => x.i);
  const board: BoardRow[] = order.map((i) => {
    const r = rows[i];
    const s = r.before;
    const state = s === "soon" ? (i === 2 ? t.boardState.soon : t.boardState.soon2) : t.boardState[s];
    return {
      date: s === "nodoc" ? "—" : r.due.replace(/ /g, "").slice(0, 6),
      code: r.code, site: r.site.toUpperCase(), state,
      tone: s === "ok" ? "ok" : s === "soon" ? "soon" : "late",
    };
  });

  return (
    <ToastStackProvider duration={3200}>
      <div className="dark pp">
        <DitherGradient className="dither" from="--dark" mid="--dark" to="--accent" />
        <nav className="nav wrap" aria-label="Arcane">
          <a className="mark" href="/" aria-label="Arcane">Arcane</a>
          <p className="pp-for">{t.for} <b>{p.company}</b></p>
          <div className="nav-end"><a className="btn btn-paper btn-sm" href={mail()}>{t.cta}</a></div>
        </nav>

        <header className="hero wrap">
          <div className="hero-copy">
            <p className="pp-greet">{p.greeting}</p>
            <h1>{t.title(p.pilotIn)}</h1>
            <p className="lede">{t.lede(p.sites.length)}</p>
            <div className="ctas">
              <a className="btn btn-paper" href={mail()}>{t.cta}</a>
              <a className="btn btn-line" href="#terms">{t.see}</a>
            </div>
            {p.validUntil && <p className="hero-note">{t.valid(p.validUntil)}</p>}
          </div>
          <Statement lang={p.lang} data={{ rows, names, company: p.company, meta: t.meta(p.sites.length) }} />
        </header>
        <p className="wrap pp-sample">{t.sample}</p>
      </div>

      <main className="paper">
        {p.note && (
          <section className="wrap section pp-note">
            <p className="pp-note-text">{p.note}</p>
            <p className="pp-sign">{t.sign}</p>
          </section>
        )}

        <section className="wrap section" id="terms">
          <div className="offers pp-offers">
            <article className="offer">
              <header>
                <p className="kind">{t.termsKind}</p>
                <h3>{t.termsName}</h3>
                <p className="lead">{t.termsLead}</p>
              </header>
              <dl>{t.terms(pilot).map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}</dl>
              <a className="btn btn-ink" href={mail()}>{t.cta}</a>
            </article>
            <div className="pp-board">
              <SplitFlapBoard title={t.boardTitle(p.company)} cols={t.boardCols} rows={board} caption={t.boardCaption} />
            </div>
          </div>
        </section>

        <ReadinessCheck lang={p.lang} onUse={(summary) => { window.location.href = mail(summary); }} />

        <section className="wrap section">
          <div className="sec-head"><h2>{t.stepsTitle}</h2></div>
          <ol className="timeline pp-steps">
            {t.steps.map(([d, h, x]) => (
              <li key={h}><p className="day num">{d}</p><h3>{h}</h3><p>{x}</p></li>
            ))}
          </ol>
        </section>
      </main>

      <section className="dark contact">
        <div className="wrap pp-final">
          <h2>{t.finalTitle}</h2>
          <p className="lede">{t.finalText}</p>
          <div className="ctas">
            <a className="btn btn-paper" href={mail()}>{t.cta}</a>
            <a className="btn btn-line" href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </div>
        </div>
        <footer className="wrap foot">
          <span className="mark">Arcane</span>
          <span>{t.private}</span>
          <p>{t.foot}</p>
        </footer>
      </section>
    </ToastStackProvider>
  );
}
