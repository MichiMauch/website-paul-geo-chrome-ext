// Renders /criteria and /criteria/<slug> to static HTML after `vite build`,
// so the pages are readable without JavaScript — by people and by crawlers.
// Each page reuses the built <head> (CSS, fonts, analytics) of dist/index.html,
// gets its own title, description, canonical and JSON-LD, and carries no
// script bundle. nginx serves /criteria/x from dist/criteria/x.html.
import { createServer } from "vite";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dist = join(process.cwd(), "dist");
const shell = readFileSync(join(dist, "index.html"), "utf8");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// JSON-LD inside <script>: keep "</script>" from closing it
const json = (o) => JSON.stringify(o).replace(/</g, "\\u003c");

function page(head, body) {
  let html = shell
    // The SPA bundle stays out: these pages are complete without it
    .replace(/<script type="module"[^>]*><\/script>\s*/g, "")
    .replace(/<link rel="modulepreload"[^>]*>\s*/g, "")
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(head.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(head.description)}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${esc(head.title)}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${esc(head.description)}" />`)
    .replace(/<meta property="og:type" content="[^"]*"\s*\/?>/, `<meta property="og:type" content="article" />`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${esc(head.title)}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${esc(head.description)}" />`)
    .replace(
      "</head>",
      `  <link rel="canonical" href="${esc(head.canonical)}" />\n    <meta property="og:url" content="${esc(head.canonical)}" />\n` +
        head.jsonLd.map((o) => `    <script type="application/ld+json">${json(o)}</script>\n`).join("") +
        "  </head>"
    )
    .replace(/<div id="root"><\/div>/, `<div id="root">${body}</div>`);
  // The direction-contract comment belongs to the landing page source only
  html = html.replace(/<!--\s*IMPECCABLE DIRECTION CONTRACT[\s\S]*?-->\s*/, "");
  return html;
}

const vite = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
try {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const React = await import("react");
  const mod = await vite.ssrLoadModule("/src/criteria/CriteriaPages.jsx");
  const out = [];
  out.push([mod.indexHead(), React.createElement(mod.CriteriaIndexPage)]);
  for (const c of mod.CRITERIA) out.push([mod.criterionHead(c), React.createElement(mod.CriterionPage, { criterion: c })]);

  mkdirSync(join(dist, "criteria"), { recursive: true });
  const urls = [];
  for (const [head, el] of out) {
    const file = head.path === "/criteria" ? join(dist, "criteria.html") : join(dist, `${head.path}.html`);
    writeFileSync(file, page(head, renderToStaticMarkup(el)));
    urls.push(head.canonical);
  }
  // A sitemap for these pages; the SPA routes are few and listed by hand
  const today = mod.REVIEWED;
  const all = [`${mod.SITE}/`, `${mod.SITE}/check`, `${mod.SITE}/bot`, ...urls];
  writeFileSync(
    join(dist, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      all.map((u) => `  <url><loc>${u}</loc>${urls.includes(u) ? `<lastmod>${today}</lastmod>` : ""}</url>`).join("\n") +
      "\n</urlset>\n"
  );
  console.log(`prerendered ${out.length} criteria pages`);
} finally {
  await vite.close();
}
