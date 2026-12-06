// /check — type an address, the check service reads the page the way an AI
// crawler does (the HTML the server sends, no JavaScript) and the result is
// printed here. Same analysis rules as the extension; the service lives in the
// extension repo under server/.
//
// The address is mirrored into ?url= so a result can be linked and reloaded.
import React from "react";
import "./radiograph.css";
import { Plate, Report, Meta, Expose, Stamped, Icon } from "./parts.jsx";
import { EdgeNav, SiteFooter, HEADER_H } from "./Radiograph.jsx";
import { criterionPathForId } from "../criteria/CriteriaPages.jsx";

// Same origin in production (the service is routed under /api), a local
// service in development (vite.config.js proxies /api).
const API = (import.meta.env.VITE_CHECK_API || "/api").replace(/\/$/, "");

const OWNER = { editorial: "Editorial", dev: "Development" };
const EFFORT = { quick: "Quick fix", medium: "Medium effort", project: "Project" };

function readUrlParam() {
  return new URLSearchParams(window.location.search).get("url") || "";
}

function hostOf(url) {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

async function runCheck(address, signal) {
  let res;
  try {
    res = await fetch(`${API}/v1/check`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: address }),
      signal,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new Error("The check service could not be reached. Please try again in a moment.");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body) throw new Error(body?.message || "The check failed. Please try again.");
  return body;
}

/* ---------- The address field ---------- */
function CheckForm({ initial, busy, onSubmit }) {
  const [value, setValue] = React.useState(initial);
  React.useEffect(() => setValue(initial), [initial]);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy && value.trim()) onSubmit(value.trim());
      }}
      style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "stretch", maxWidth: 980 }}
    >
      <label htmlFor="check-url" className="rg-stamp" style={{ flexBasis: "100%", color: "var(--d4)" }}>
        Address of the page
      </label>
      {/* type="text", not "url": "example.com" without a scheme must be enough */}
      <input
        id="check-url"
        type="text"
        inputMode="url"
        autoComplete="url"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck="false"
        placeholder="example.com"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="rg-input"
        style={{ flex: "1 1 320px" }}
      />
      <button type="submit" className="rg-btn" disabled={busy} aria-busy={busy}>
        <span>{busy ? "Reading…" : "Check"}</span>
        <Icon name="arrow" size={17} />
      </button>
    </form>
  );
}

/* ---------- A category: five bars, filled to the measured score ---------- */
function CategoryRow({ name, score, maxScore }) {
  return (
    <div style={{ borderTop: "1px solid var(--d2)", paddingTop: 14 }}>
      <span style={{ display: "flex", alignItems: "center", gap: 5 }} aria-hidden="true">
        {Array.from({ length: maxScore }).map((_, i) => {
          const fill = Math.max(0, Math.min(1, score - i));
          return (
            <span key={i} style={{ flex: 1, height: 9, background: "var(--d1)", position: "relative" }}>
              <span
                style={{
                  position: "absolute",
                  inset: 0,
                  width: `${fill * 100}%`,
                  background: "var(--em)",
                }}
              />
            </span>
          );
        })}
      </span>
      <div
        className="rg-sign"
        style={{ marginTop: 12, fontSize: "clamp(17px, 1.5vw, 25px)", fontWeight: 700, lineHeight: 1, color: "var(--d6)" }}
      >
        {name}
      </div>
      <div className="rg-num" style={{ marginTop: 6, fontSize: 12, color: score < 2.5 ? "var(--mark)" : "var(--d4)" }}>
        {score.toFixed(1)} of {maxScore}
      </div>
    </div>
  );
}

/* ---------- The reading: total, six disciplines ---------- */
function Reading({ result }) {
  const failing = result.rating.level === "poor";
  const redirected = hostOf(result.finalUrl) !== hostOf(result.url) || result.finalUrl !== result.url;
  return (
    <Plate label="Result" style={{ paddingTop: "clamp(48px, 8vh, 96px)" }}>
      <Expose>
        <Meta>
          {result.finalUrl}
          {redirected ? ` · redirected from ${result.url}` : ""}
          {result.pageType ? ` · ${result.pageType}` : ""}
        </Meta>
        <div style={{ display: "flex", alignItems: "baseline", gap: "clamp(12px, 1.6vw, 24px)", flexWrap: "wrap", marginTop: 18 }}>
          <span
            className="rg-num"
            style={{
              fontSize: "clamp(72px, 12vw, 190px)",
              lineHeight: 0.9,
              color: failing ? "var(--mark)" : "var(--em)",
            }}
          >
            {result.totalScore.toFixed(1)}
          </span>
          <span className="rg-num" style={{ fontSize: "clamp(20px, 2.4vw, 36px)", color: "var(--d4)" }}>
            / {result.maxScore}
          </span>
          <span className="rg-sign rg-s4" style={{ color: "var(--d6)" }}>
            {result.rating.label}
          </span>
        </div>
      </Expose>

      <div className="rg-six" style={{ marginTop: "clamp(40px, 6vh, 72px)" }}>
        {result.categories.map((c) => (
          <CategoryRow key={c.name} {...c} />
        ))}
      </div>

      <div style={{ marginTop: "clamp(36px, 5vh, 60px)", display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
        <Stamped href={`${API}/report/${result.reportId}`} target="_blank" rel="noopener" ghost>
          Open the full report
        </Stamped>
        <Meta>Report with every fix snippet · kept for 24 hours</Meta>
      </div>
    </Plate>
  );
}

/* ---------- What to fix, in the tool's own words ---------- */
function Findings({ result }) {
  if (!result.findings.length) return null;
  return (
    <Report label="What to fix">
      <h2 className="rg-sign rg-s3" style={{ maxWidth: "14ch" }}>
        What to fix, <span style={{ color: "var(--em-deep)" }}>most important first.</span>
      </h2>
      <ol style={{ listStyle: "none", padding: 0, margin: "clamp(30px, 4.6vh, 56px) 0 0", maxWidth: 980 }}>
        {result.findings.map((f, i) => (
          <li key={f.key} style={{ borderTop: "1px solid var(--paper-rule)", padding: "16px 0", display: "grid", gridTemplateColumns: "3ch 1fr", gap: 14 }}>
            <span className="rg-num" style={{ fontSize: 13, color: "var(--paper-d3)", paddingTop: 3 }}>
              {String(i + 1).padStart(2, "0")}
            </span>
            <div>
              <p style={{ margin: 0, fontFamily: "var(--read)", fontSize: "clamp(14.5px, 1.05vw, 17px)", lineHeight: 1.55, color: "var(--paper-ink)" }}>
                {f.text}
              </p>
              {(f.owner || f.effort) && (
                <Meta tone="paper" style={{ marginTop: 6 }}>
                  {[OWNER[f.owner], EFFORT[f.effort]].filter(Boolean).join(" · ")}
                </Meta>
              )}
            </div>
          </li>
        ))}
      </ol>
    </Report>
  );
}

/* ---------- Every criterion, folded per discipline ---------- */
function Criteria({ result }) {
  return (
    <Plate label="Every criterion" grid={false}>
      <h2 className="rg-sign rg-s3" style={{ maxWidth: "12ch", color: "var(--d6)" }}>
        Every criterion, <span style={{ color: "var(--em)" }}>measured.</span>
      </h2>
      <p className="rg-read" style={{ marginTop: 18 }}>
        Each criterion links to its page: what is checked, why it matters and how it is weighted. <a className="rg-link" href="/criteria">All criteria and the method</a>.
      </p>
      <div style={{ marginTop: "clamp(30px, 4.6vh, 56px)", maxWidth: 980 }}>
        {result.categories.map((c) => (
          <details key={c.name} className="rg-fold">
            <summary>
              <span className="rg-sign" style={{ fontSize: "clamp(17px, 1.5vw, 25px)", fontWeight: 700, color: "var(--d6)" }}>
                {c.name}
              </span>
              <span className="rg-num" style={{ fontSize: 12, color: "var(--d4)" }}>
                {c.criteria.filter((x) => x.met).length}/{c.criteria.length} met · {c.score.toFixed(1)} of {c.maxScore}
              </span>
            </summary>
            <ul style={{ listStyle: "none", padding: 0, margin: "0 0 18px" }}>
              {c.criteria.map((k) => (
                <li key={k.label} style={{ borderTop: "1px solid var(--d1)", padding: "12px 0", display: "grid", gridTemplateColumns: "22px 1fr", gap: 10 }}>
                  <span style={{ color: k.met ? "var(--em)" : "var(--mark)", paddingTop: 2 }} aria-label={k.met ? "met" : "not met"}>
                    <Icon name={k.met ? "check" : "bang"} size={16} />
                  </span>
                  <div>
                    <div style={{ fontFamily: "var(--read)", fontSize: 16, color: "var(--d6)" }}>
                      {criterionPathForId(k.id) ? (
                        <a className="rg-link" href={criterionPathForId(k.id)} style={{ color: "var(--d6)" }}>{k.label}</a>
                      ) : (
                        k.label
                      )}
                      {k.value ? <span className="rg-num" style={{ fontSize: 12, color: "var(--d4)", marginLeft: 10 }}>{k.value}</span> : null}
                    </div>
                    {k.fix ? (
                      <p className="rg-read" style={{ fontSize: 15, marginTop: 6 }}>
                        {k.fix}
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </Plate>
  );
}

/* ---------- What this check does not see ---------- */
function Limits() {
  return (
    <Report label="The extension">
      <div className="rg-margin">
        <h2 className="rg-sign rg-s3 rg-margin-head">Behind a login?</h2>
        <div>
          <p className="rg-read">
            This check reads the HTML your server sends, without running JavaScript — the same view GPTBot or ClaudeBot gets.
            For pages behind a login, staging sites and pages built in the browser, use the <strong>Chrome extension</strong>.
            It runs the same rules on the page in your tab, shows every finding on the page itself, and sends nothing anywhere.
          </p>
          <div style={{ marginTop: 26 }}>
            <Stamped ghost>Add to Chrome — free</Stamped>
          </div>
        </div>
      </div>
    </Report>
  );
}

/* ============================================================ */
export default function CheckPage() {
  const [address, setAddress] = React.useState(readUrlParam);
  const [state, setState] = React.useState({ status: "idle" });
  const abortRef = React.useRef(null);

  const check = React.useCallback((value, { push = true } = {}) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setAddress(value);
    if (push) {
      const next = `/check?url=${encodeURIComponent(value)}`;
      if (window.location.pathname + window.location.search !== next) window.history.pushState(null, "", next);
    }
    setState({ status: "loading", address: value });
    runCheck(value, ctrl.signal).then(
      (result) => !ctrl.signal.aborted && setState({ status: "done", result }),
      (err) => err.name !== "AbortError" && setState({ status: "error", message: err.message })
    );
  }, []);

  // A link with ?url= runs right away; back/forward re-runs (cached on the service)
  React.useEffect(() => {
    const initial = readUrlParam();
    if (initial) check(initial, { push: false });
    const onPop = () => {
      const v = readUrlParam();
      if (v) check(v, { push: false });
      else setState({ status: "idle" });
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      abortRef.current?.abort();
    };
  }, [check]);

  React.useEffect(() => {
    document.title = state.status === "done"
      ? `${hostOf(state.result.finalUrl)} · ${state.result.totalScore.toFixed(1)}/30 — Paul AI GEO Analyzer`
      : "Check a page — Paul AI GEO Analyzer";
  }, [state]);

  return (
    <div className="rg">
      <EdgeNav />
      <Plate
        label="Check a page"
        style={{ paddingTop: `calc(${HEADER_H}px + clamp(40px, 9vh, 120px))`, paddingBottom: "clamp(48px, 8vh, 96px)" }}
      >
        <Expose>
          <h1 className="rg-sign rg-s2" style={{ maxWidth: "12ch" }}>
            Read a page <span style={{ color: "var(--em)" }}>like a crawler.</span>
          </h1>
        </Expose>
        <p className="rg-read" style={{ marginTop: "clamp(22px, 3vh, 36px)", maxWidth: "52ch" }}>
          Enter any public address. Paul fetches the HTML the way an AI crawler gets it, scores it <strong>0 to 30</strong> across
          six disciplines and lists what to fix.
        </p>
        <div style={{ marginTop: "clamp(28px, 4vh, 48px)" }}>
          <CheckForm initial={address} busy={state.status === "loading"} onSubmit={(v) => check(v)} />
        </div>
        <div aria-live="polite" style={{ marginTop: 18, minHeight: 24 }}>
          {state.status === "loading" && (
            <Meta>Reading {hostOf(state.address.includes("://") ? state.address : `https://${state.address}`)} · usually a few seconds, slow sites up to half a minute</Meta>
          )}
          {state.status === "error" && (
            <p
              role="alert"
              style={{ margin: 0, fontFamily: "var(--read)", fontSize: 16, color: "var(--d6)", paddingLeft: 14, boxShadow: "inset 2px 0 0 var(--mark)" }}
            >
              {state.message}
            </p>
          )}
          {state.status === "idle" && (
            <Meta>Runs on our server · public pages only · no account · not published · kept 12 months for our statistics</Meta>
          )}
        </div>
      </Plate>

      {state.status === "done" && (
        <>
          <Reading result={state.result} />
          <Findings result={state.result} />
          <Criteria result={state.result} />
        </>
      )}
      <Limits />
      <Plate label="Footer" style={{ paddingTop: 0, paddingBottom: 0 }} grid={false}>
        <SiteFooter />
      </Plate>
    </div>
  );
}
