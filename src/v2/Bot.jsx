// /bot — the page the check service's user agent points to
// ("PaulGEO/1.0; +https://geo.mauch.rocks/bot"). For site owners who find
// PaulGEO in their logs: what it is, what it requests, how to keep it out.
// Keep the request list in step with server/ in the extension repo.
import React from "react";
import "./radiograph.css";
import { Plate, Report, Meta, Expose, Stamped } from "./parts.jsx";
import { EdgeNav, SiteFooter, HEADER_H } from "./Radiograph.jsx";

const REQUESTS = [
  ["The page", "The one address someone entered on geo.mauch.rocks/check, plus its redirects."],
  ["/robots.txt", "Read first. If it disallows PaulGEO for that page, nothing else is requested."],
  ["/llms.txt, /llms-full.txt", "To see whether the site describes itself for language models."],
  ["Sitemap", "The sitemaps listed in robots.txt, otherwise /sitemap.xml."],
  ["/BingSiteAuth.xml", "To see whether the site is verified in Bing Webmaster Tools."],
  ["Firewall probe", "The same page once each with the user agents of OAI-SearchBot, GPTBot, ClaudeBot and PerplexityBot. Only the status code is read, to tell the site owner whether a firewall or CDN blocks AI crawlers."],
];

const LIMITS = [
  ["Trigger", "only a person entering an address — no crawling, no link following"],
  ["Same address", "fetched at most once per hour"],
  ["Per site", "at most 60 checks a day"],
  ["Timeout", "15 s per request"],
  ["Size", "5 MB per response"],
  ["Ports", "80 and 443 only"],
];

function Row({ term, children, paper }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(150px, 30%) 1fr",
        gap: 18,
        padding: "14px 0",
        borderTop: `1px solid ${paper ? "var(--paper-rule)" : "var(--d1)"}`,
      }}
    >
      <span className="rg-num" style={{ fontSize: 13, color: paper ? "var(--paper-ink)" : "var(--d6)" }}>
        {term}
      </span>
      <span style={{ fontFamily: "var(--read)", fontSize: 16, lineHeight: 1.55, color: paper ? "var(--paper-d3)" : "var(--d5)" }}>
        {children}
      </span>
    </div>
  );
}

export default function BotPage() {
  React.useEffect(() => {
    document.title = "PaulGEO crawler — Paul AI GEO Analyzer";
  }, []);
  return (
    <div className="rg">
      <EdgeNav />
      <Plate
        label="The PaulGEO crawler"
        style={{ paddingTop: `calc(${HEADER_H}px + clamp(40px, 9vh, 120px))` }}
      >
        <Expose>
          <h1 className="rg-sign rg-s2" style={{ maxWidth: "11ch" }}>
            PaulGEO <span style={{ color: "var(--em)" }}>in your logs?</span>
          </h1>
        </Expose>
        <p className="rg-read" style={{ marginTop: "clamp(22px, 3vh, 36px)" }}>
          PaulGEO is the fetcher behind the <a className="rg-link" href="/check">online check</a> of the Paul AI GEO
          Analyzer. It runs only when a person enters an address there, and it reads that one page the way an AI
          crawler would — the HTML your server sends, without JavaScript — to score how well answer engines can
          read and cite it. It does not crawl, follow links, or store your content.
        </p>
        <Meta style={{ marginTop: 22 }}>User agent · Mozilla/5.0 (compatible; PaulGEO/1.0; +https://geo.mauch.rocks/bot)</Meta>

        <h2 className="rg-sign rg-s4" style={{ marginTop: "clamp(48px, 8vh, 96px)", color: "var(--d6)" }}>
          What one check requests
        </h2>
        <div style={{ marginTop: 18, maxWidth: 980 }}>
          {REQUESTS.map(([t, d]) => (
            <Row key={t} term={t}>{d}</Row>
          ))}
        </div>

        <h2 className="rg-sign rg-s4" style={{ marginTop: "clamp(48px, 8vh, 96px)", color: "var(--d6)" }}>
          Limits
        </h2>
        <div style={{ marginTop: 18, maxWidth: 980 }}>
          {LIMITS.map(([t, d]) => (
            <Row key={t} term={t}>{d}</Row>
          ))}
        </div>
      </Plate>

      <Report label="Keep PaulGEO out">
        <div className="rg-margin">
          <h2 className="rg-sign rg-s3 rg-margin-head">Keep it out</h2>
          <div>
            <p className="rg-read">
              PaulGEO follows robots.txt by the usual rules: a group for <strong>PaulGEO</strong> wins, otherwise the{" "}
              <strong>*</strong> group applies, and the longest matching path decides. To block it from your whole site:
            </p>
            <pre
              className="rg-num"
              style={{ margin: "20px 0 0", padding: "18px 20px", background: "var(--paper-lit)", boxShadow: "inset 0 0 0 1px var(--paper-rule)", fontSize: 14, color: "var(--paper-ink)", overflowX: "auto" }}
            >
{`User-agent: PaulGEO
Disallow: /`}
            </pre>
            <p className="rg-read" style={{ marginTop: 22 }}>
              The firewall probe uses the AI crawlers' own user agents on purpose — that is the only way to see what
              your firewall does to them. It is one request per crawler, only for the page being checked. Questions
              or a problem with PaulGEO: <a className="rg-link" href="mailto:michi@mauch.ai">michi@mauch.ai</a>.
            </p>
            <div style={{ marginTop: 26 }}>
              <Stamped href="/check" ghost>Try the check</Stamped>
            </div>
          </div>
        </div>
      </Report>

      <Plate label="Footer" style={{ paddingTop: 0, paddingBottom: 0 }} grid={false}>
        <SiteFooter />
      </Plate>
    </div>
  );
}
