// /criteria and /criteria/<slug> — the analysis criteria, one public page
// each: what is checked, why it matters for AI search, how to fix it (with the
// copy-paste template), and how it is weighted.
//
// The content comes from criteria.generated.json, exported from the extension
// repo (`npm run criteria:export -- <path>`), so these pages say exactly what
// the analysis does. At build time scripts/prerender-criteria.mjs renders
// them to static HTML (no JavaScript needed to read them); in development the
// SPA router renders the same components.
//
// Static rendering means: no Expose, no hooks that depend on the browser.
import React from "react";
import data from "./criteria.generated.json";
import { SOURCES } from "./sources.js";
import { Plate, Report, Meta, Stamped } from "../v2/parts.jsx";
import { EdgeNav, SiteFooter, HEADER_H } from "../v2/Radiograph.jsx";

export const SITE = "https://geo.mauch.rocks";
// Shown as "last reviewed" and used as dateModified; bump when the texts change
export const REVIEWED = "2026-12-06";
// First publication of the criteria pages
export const PUBLISHED = "2026-12-06";
export const AUTHOR = { name: "Michael Mauch", org: "NETNODE", orgUrl: "https://www.netnode.ch" };

// The entities behind the pages, linked by @id across all of them
const PERSON = {
  "@type": "Person",
  "@id": `${SITE}/#michael-mauch`,
  name: AUTHOR.name,
  url: AUTHOR.orgUrl,
  worksFor: { "@type": "Organization", "@id": `${AUTHOR.orgUrl}/#org`, name: AUTHOR.org, url: AUTHOR.orgUrl },
};
const PUBLISHER = {
  "@type": "Organization",
  "@id": `${AUTHOR.orgUrl}/#org`,
  name: AUTHOR.org,
  url: AUTHOR.orgUrl,
  sameAs: ["https://github.com/MichiMauch/geo-chrome-ext", "https://chromewebstore.google.com/detail/paul-ai-geo-analyzer/eemhdjjmecfgooahgoknmolojnjmiiic"],
};

export const CATEGORIES = data.categories;
export const CRITERIA = data.criteria;
const byId = Object.fromEntries(CRITERIA.map((c) => [c.id, c]));
const categoryOf = (c) => CATEGORIES.find((k) => k.id === c.category);
export const criterionPath = (c) => `/criteria/${c.slug}`;

/** criterion id from the analysis ("criterion_llmsTxt" or "llmsTxt") → page path */
export function criterionPathForId(id) {
  const c = byId[String(id || "").replace(/^criterion_/, "")];
  return c ? criterionPath(c) : null;
}

/* The fix texts are written for the HTML report, which shows the template in
   its recommendations and names the affected elements above. On a page of its
   own the template sits right below, and there is no "above". */
function adapt(text, hasSnippet) {
  if (!text) return text;
  let t = text
    .replace(/A template(?: for a source list)? is under “Recommendations” → “Show snippet”\./g, hasSnippet ? "The template is below." : "")
    .replace(/,? ?an example is in the recommendations above\./gi, hasSnippet ? ". The template below shows an example." : ".")
    .replace(/\((?:copy-paste )?template in the recommendations\)/g, hasSnippet ? "(template below)" : "")
    .replace(/the hardest paragraph named above/g, "the hardest paragraph")
    .replace(/the details listed above as missing/g, "the missing details")
    .replace(/the missing elements listed above/g, "the missing elements");
  return t.replace(/\.\s*\./g, ".").replace(/\s{2,}/g, " ").replace(/\s+([.,;])/g, "$1").trim();
}

const firstSentences = (text, max = 158) => {
  const out = [];
  for (const s of String(text).split(/(?<=[.!?])\s+/)) {
    if ((out.join(" ") + " " + s).trim().length > max) break;
    out.push(s);
  }
  return out.join(" ") || String(text).slice(0, max - 1) + "…";
};

// 120 to 160 characters: the opening of the "why" text, completed with what
// the page offers when that opening is short
function describe(c) {
  const lead = firstSentences(c.why.en, 120);
  const tail = " How the GEO check scores it, and how to fix it.";
  return (lead.length + tail.length <= 160 ? lead + tail : firstSentences(c.why.en, 158)).trim();
}

/* ---------- Head data for the prerender (title, description, JSON-LD) ---------- */
export function criterionHead(c) {
  const cat = categoryOf(c);
  const url = `${SITE}${criterionPath(c)}`;
  const description = describe(c);
  return {
    path: criterionPath(c),
    title: [`${c.name.en} · GEO criterion · Paul AI GEO Analyzer`, `${c.name.en} · GEO criterion · Paul`, `${c.name.en} · GEO criterion`].find((t) => t.length <= 60) || c.name.en,
    description,
    canonical: url,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "TechArticle",
        "@id": `${url}#article`,
        headline: `${c.name.en}: what the GEO check looks at and how to fix it`,
        description,
        about: { "@type": "Thing", name: c.name.en },
        articleSection: cat.name.en,
        inLanguage: "en",
        url,
        dateModified: REVIEWED,
        datePublished: PUBLISHED,
        author: PERSON,
        publisher: PUBLISHER,
        citation: (SOURCES[c.id] || []).map(([name, url]) => ({ "@type": "CreativeWork", name, url })),
        mainEntityOfPage: url,
        isPartOf: { "@type": "WebSite", "@id": `${SITE}/#site`, name: "Paul AI GEO Analyzer", url: SITE },
      },
      breadcrumbs([
        ["Paul AI GEO Analyzer", SITE + "/"],
        ["Criteria", `${SITE}/criteria`],
        [c.name.en, url],
      ]),
    ],
  };
}

export function indexHead() {
  const url = `${SITE}/criteria`;
  const description = `How Paul scores a page 0 to 30 for AI search: ${CRITERIA.length} criteria in six categories, each with its weight, why it matters and how to fix it.`;
  return {
    path: "/criteria",
    title: "GEO criteria and scoring method · Paul AI GEO Analyzer",
    description,
    canonical: url,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "@id": `${url}#page`,
        name: "The GEO criteria",
        description,
        url,
        dateModified: REVIEWED,
        inLanguage: "en",
        datePublished: PUBLISHED,
        author: PERSON,
        publisher: PUBLISHER,
        hasPart: CRITERIA.map((c) => ({ "@type": "TechArticle", name: c.name.en, url: `${SITE}${criterionPath(c)}` })),
      },
      breadcrumbs([
        ["Paul AI GEO Analyzer", SITE + "/"],
        ["Criteria", url],
      ]),
    ],
  };
}

function breadcrumbs(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
  };
}

/* ---------- Shared pieces ---------- */
function Crumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="rg-stamp" style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexWrap: "wrap", gap: 10, color: "var(--d4)" }}>
        {items.map(([label, href], i) => (
          <li key={label} style={{ display: "flex", gap: 10 }}>
            {i > 0 && <span aria-hidden="true">/</span>}
            {href ? (
              <a className="rg-link" href={href} style={{ color: "var(--d4)" }}>{label}</a>
            ) : (
              <span aria-current="page" style={{ color: "var(--d5)" }}>{label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Byline() {
  return (
    <Meta style={{ marginTop: 18 }}>
      By <a className="rg-link" href={AUTHOR.orgUrl} style={{ color: "var(--d4)" }}>{AUTHOR.name}, {AUTHOR.org}</a>
      {" · "}Last reviewed <time dateTime={REVIEWED}>{new Date(REVIEWED + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</time>
    </Meta>
  );
}

/* The way into the online check, as a plain GET form: works without JS. */
function CheckForm({ label = "Check a page for this" }) {
  return (
    <form action="/check" method="get" style={{ maxWidth: 620 }}>
      <label htmlFor="criteria-check" className="rg-stamp" style={{ display: "block", marginBottom: 10, color: "var(--paper-d3)" }}>
        {label}
      </label>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <input
          id="criteria-check"
          name="url"
          type="text"
          inputMode="url"
          autoComplete="url"
          spellCheck="false"
          placeholder="example.com"
          className="rg-input"
          style={{ flex: "1 1 240px", padding: "12px 14px", fontSize: 15 }}
          required
        />
        <button type="submit" className="rg-btn rg-btn--sm rg-btn--ghost">
          <span>Check</span>
        </button>
      </div>
    </form>
  );
}

function Shell({ children }) {
  return (
    <div className="rg">
      <EdgeNav />
      <main>{children}</main>
      <Plate label="Footer" style={{ paddingTop: 0, paddingBottom: 0 }} grid={false}>
        <SiteFooter />
      </Plate>
    </div>
  );
}

const H2 = ({ children, paper }) => (
  <h2 className="rg-sign rg-s4" style={{ color: paper ? "var(--paper-ink)" : "var(--d6)", margin: 0 }}>
    {children}
  </h2>
);

/* ---------- One criterion ---------- */
export function CriterionPage({ criterion: c }) {
  const cat = categoryOf(c);
  const siblings = cat.criteria.map((id) => byId[id]);
  const total = data.categoryWeights[c.category];
  const hasSnippet = Boolean(c.snippet);
  const fixes = [c.fix.en, ...c.fixCases.en.map((x) => x.text)].filter(Boolean).map((t) => adapt(t, hasSnippet));
  const index = CRITERIA.indexOf(c);
  const next = CRITERIA[(index + 1) % CRITERIA.length];

  return (
    <Shell>
      <article>
      <Plate label={c.name.en} style={{ paddingTop: `calc(${HEADER_H}px + clamp(36px, 7vh, 96px))` }}>
        <Crumbs items={[["Home", "/"], ["Criteria", "/criteria"], [c.name.en]]} />
        <h1 className="rg-sign rg-s2" style={{ marginTop: 26, maxWidth: "14ch", color: "var(--d6)" }}>
          {c.name.en}
        </h1>
        <Meta style={{ marginTop: 22 }}>
          {cat.name.en} · weight {c.weight} of {total}
          {c.when ? ` · counts on: ${c.when}` : " · counts on every page"}
        </Meta>
        <Byline />

        <section style={{ marginTop: "clamp(40px, 7vh, 84px)" }} aria-labelledby="why">
          <h2 id="why" className="rg-sign rg-s4" style={{ color: "var(--d6)", margin: 0 }}>Why it matters for AI search</h2>
          <p className="rg-read" style={{ marginTop: 18 }}>{c.why.en}</p>
        </section>
      </Plate>

      <Report label="How to fix it">
        <section aria-labelledby="fix">
          <h2 id="fix" className="rg-sign rg-s3" style={{ margin: 0, maxWidth: "14ch" }}>How to fix it</h2>
          {fixes.length > 1 ? (
            <ul style={{ margin: "24px 0 0", padding: 0, listStyle: "none", maxWidth: "62ch" }}>
              {fixes.map((t) => (
                <li key={t} className="rg-read" style={{ borderTop: "1px solid var(--paper-rule)", padding: "14px 0" }}>{t}</li>
              ))}
            </ul>
          ) : (
            <p className="rg-read" style={{ marginTop: 24 }}>{fixes[0]}</p>
          )}
        </section>

        {hasSnippet && (
          <section style={{ marginTop: "clamp(36px, 6vh, 64px)" }} aria-labelledby="template">
            <H2 paper><span id="template">Template</span></H2>
            {c.snippet.note && <p className="rg-read" style={{ marginTop: 14 }}>{c.snippet.note.replace(/`/g, "")}</p>}
            <pre
              className="rg-num"
              style={{ margin: "18px 0 0", padding: "18px 20px", background: "var(--paper-lit)", boxShadow: "inset 0 0 0 1px var(--paper-rule)", fontSize: 13, lineHeight: 1.6, color: "var(--paper-ink)", overflowX: "auto", maxWidth: 980, whiteSpace: "pre" }}
            >
              <code>{c.snippet.code}</code>
            </pre>
          </section>
        )}

        {SOURCES[c.id]?.length ? (
          <section style={{ marginTop: "clamp(36px, 6vh, 64px)" }} aria-labelledby="sources">
            <H2 paper><span id="sources">Sources and further reading</span></H2>
            <ul style={{ margin: "14px 0 0", padding: 0, listStyle: "none" }}>
              {SOURCES[c.id].map(([name, url]) => (
                <li key={url} className="rg-read" style={{ padding: "6px 0" }}>
                  <a className="rg-link" href={url} rel="noopener">{name}</a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section style={{ marginTop: "clamp(36px, 6vh, 64px)" }} aria-labelledby="score">
          <H2 paper><span id="score">How it is scored</span></H2>
          <p className="rg-read" style={{ marginTop: 14 }}>
            Each criterion is met fully, partly or not at all. A category&rsquo;s score is the weighted share of what is met,
            times five: <strong>Σ(weight × fulfilment) ÷ Σ(weights that apply) × 5</strong>. Criteria that do not apply to a
            page type are left out of both sums. The six category scores add up to the total of 0 to 30.
            {" "}<a className="rg-link" href="/criteria">The full method</a>.
          </p>
          <table style={{ marginTop: 22, borderCollapse: "collapse", width: "100%", maxWidth: 620 }}>
            <caption className="rg-stamp" style={{ textAlign: "left", color: "var(--paper-d3)", paddingBottom: 10 }}>
              Weights in {cat.name.en}
            </caption>
            <tbody>
              {siblings.map((s) => (
                <tr key={s.id} style={{ borderTop: "1px solid var(--paper-rule)" }}>
                  <th scope="row" style={{ textAlign: "left", fontWeight: s.id === c.id ? 700 : 400, padding: "10px 0", fontFamily: "var(--read)", fontSize: 15 }}>
                    {s.id === c.id ? s.name.en : <a className="rg-link" href={criterionPath(s)}>{s.name.en}</a>}
                    {s.when ? <span className="rg-stamp" style={{ display: "block", color: "var(--paper-d3)", fontSize: 10, marginTop: 4 }}>{s.when}</span> : null}
                  </th>
                  <td className="rg-num" style={{ textAlign: "right", padding: "10px 0", fontSize: 14 }}>{s.weight}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section style={{ marginTop: "clamp(44px, 7vh, 80px)", paddingTop: 30, borderTop: "2px solid var(--paper-ink)" }}>
          <CheckForm label={`Check whether a page meets “${c.name.en}”`} />
          <p className="rg-read" style={{ marginTop: 22 }}>
            Next criterion: <a className="rg-link" href={criterionPath(next)}>{next.name.en}</a>
          </p>
        </section>
      </Report>
      </article>
    </Shell>
  );
}

/* ---------- The method and the list ---------- */
const BANDS = [
  ["25–30", "Excellent"],
  ["19–24", "Good"],
  ["12–18", "Needs improvement"],
  ["0–11", "Critical"],
];

export function CriteriaIndexPage() {
  return (
    <Shell>
      <Plate label="The criteria" style={{ paddingTop: `calc(${HEADER_H}px + clamp(36px, 7vh, 96px))` }}>
        <Crumbs items={[["Home", "/"], ["Criteria"]]} />
        <h1 className="rg-sign rg-s2" style={{ marginTop: 26, maxWidth: "12ch", color: "var(--d6)" }}>
          How a page is <span style={{ color: "var(--em)" }}>scored.</span>
        </h1>
        <Byline />
        <p className="rg-read" style={{ marginTop: 26 }}>
          Paul checks a page against <strong>{CRITERIA.length} criteria in six categories</strong> and scores it from 0 to 30.
          Every check works on the page source — the HTML, the structured data, robots.txt, the sitemap — so every result can be
          traced back to something on the page. No language model is involved, and nothing is estimated.
        </p>

        <section style={{ marginTop: "clamp(40px, 7vh, 84px)" }} aria-labelledby="method">
          <h2 id="method" className="rg-sign rg-s4" style={{ color: "var(--d6)", margin: 0 }}>The method in four steps</h2>
          <ol className="rg-read" style={{ marginTop: 18, paddingLeft: "1.3em" }}>
            <li style={{ marginBottom: 10 }}>The page type is detected (start page, article, product page, other). Criteria that make no sense for a type are left out instead of failing — an author byline on a shop&rsquo;s start page, for example.</li>
            <li style={{ marginBottom: 10 }}>Each remaining criterion is met fully, partly or not at all, measured from the page itself.</li>
            <li style={{ marginBottom: 10 }}>Per category: <strong>Σ(weight × fulfilment) ÷ Σ(weights that apply) × 5</strong>, rounded to one decimal.</li>
            <li>The six category scores add up to the total.</li>
          </ol>
          <table style={{ marginTop: 26, borderCollapse: "collapse", width: "100%", maxWidth: 520 }}>
            <caption className="rg-stamp" style={{ textAlign: "left", color: "var(--d4)", paddingBottom: 10 }}>Rating bands</caption>
            <tbody>
              {BANDS.map(([range, label]) => (
                <tr key={range} style={{ borderTop: "1px solid var(--d1)" }}>
                  <td className="rg-num" style={{ padding: "10px 0", color: "var(--d6)", width: 90 }}>{range}</td>
                  <td style={{ padding: "10px 0", fontFamily: "var(--read)", color: "var(--d5)" }}>{label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </Plate>

      <Report label="All criteria">
        <h2 className="rg-sign rg-s3" style={{ margin: 0, maxWidth: "14ch" }}>All {CRITERIA.length} criteria</h2>
        <p className="rg-read" style={{ marginTop: 18 }}>
          The number after each criterion is its weight within the category. Higher weight, more influence on the score.
        </p>
        {CATEGORIES.map((cat) => (
          <section key={cat.id} id={cat.slug} style={{ marginTop: "clamp(34px, 5vh, 56px)", maxWidth: 980 }}>
            <H2 paper>{cat.name.en}</H2>
            <ul style={{ listStyle: "none", padding: 0, margin: "14px 0 0" }}>
              {cat.criteria.map((id) => {
                const c = byId[id];
                return (
                  <li key={id} style={{ borderTop: "1px solid var(--paper-rule)", padding: "12px 0", display: "grid", gridTemplateColumns: "1fr auto", gap: 16, alignItems: "baseline" }}>
                    <span>
                      <a className="rg-link" href={criterionPath(c)} style={{ fontFamily: "var(--read)", fontSize: 16, color: "var(--paper-ink)" }}>{c.name.en}</a>
                      {c.when ? <span className="rg-stamp" style={{ display: "block", color: "var(--paper-d3)", fontSize: 10, marginTop: 4 }}>{c.when}</span> : null}
                    </span>
                    <span className="rg-num" style={{ fontSize: 14, color: "var(--paper-d3)" }}>{c.weight}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        <section style={{ marginTop: "clamp(44px, 7vh, 80px)", paddingTop: 30, borderTop: "2px solid var(--paper-ink)" }}>
          <CheckForm label="Check a page against all criteria" />
          <div style={{ marginTop: 26 }}>
            <Stamped ghost>Or use the Chrome extension — free</Stamped>
          </div>
        </section>
      </Report>
    </Shell>
  );
}
