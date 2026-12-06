import React from "react";
import ReactDOM from "react-dom/client";
import Landing from "./landing/Landing.jsx";
import RadiographLanding from "./v2/Radiograph.jsx";
import CheckPage from "./v2/Check.jsx";
import BotPage from "./v2/Bot.jsx";
import { CriteriaIndexPage, CriterionPage, CRITERIA } from "./criteria/CriteriaPages.jsx";
import { LegalPage } from "./legal/Legal.jsx";
import { PrivacyPolicyPage } from "./legal/PrivacyPolicy.jsx";
import { ChangelogPage } from "./changelog/Changelog.jsx";
import { HighlightsPage } from "./changelog/Highlights.jsx";
import "./styles/index.css";

// Path-based routing, no router dep. Served by nginx's SPA fallback
// (try_files … /index.html) + absolute asset paths (vite base "/"), so a
// direct load or refresh of any of these paths works.
const PATH_VIEW = {
  "/privacy": "privacy",
  "/legal-notice": "legal-notice",
  "/changelog": "changelog",
  "/tech-changelog": "tech-changelog",
  "/check": "check",
  "/bot": "bot",
  // The previous "Bold & Minimal" landing page, kept reachable after the
  // redesign so a rollback needs no deploy. /v2 still resolves for anyone
  // holding a link from the prototype phase.
  "/v1": "v1",
  "/v2": "home",
};

// Legacy #-links → new paths, so old URLs (e.g. shared #impressum) keep working.
const LEGACY_HASH = {
  impressum: "/legal-notice",
  datenschutz: "/privacy",
  changelog: "/changelog",
  "tech-changelog": "/tech-changelog",
};

function getView() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  if (path === "/criteria") return "criteria";
  // In production nginx serves the prerendered HTML for these; the SPA only
  // renders them in development and as a fallback
  if (path.startsWith("/criteria/")) return "criterion:" + path.slice("/criteria/".length);
  return PATH_VIEW[path] || "home";
}

function App() {
  const [view, setView] = React.useState(getView);

  React.useEffect(() => {
    // One-time migration of any legacy hash to its new path.
    const hash = window.location.hash.replace(/^#\/?/, "");
    if (hash && LEGACY_HASH[hash]) {
      window.history.replaceState(null, "", LEGACY_HASH[hash]);
      setView(getView());
      window.scrollTo(0, 0);
    }
    const onPop = () => { setView(getView()); window.scrollTo(0, 0); };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  if (view === "criteria") return <CriteriaIndexPage />;
  if (view.startsWith("criterion:")) {
    const c = CRITERIA.find((x) => x.slug === view.slice("criterion:".length));
    return c ? <CriterionPage criterion={c} /> : <CriteriaIndexPage />;
  }
  switch (view) {
    case "privacy": return <PrivacyPolicyPage />;
    case "legal-notice": return <LegalPage />;
    case "changelog": return <HighlightsPage />;
    case "tech-changelog": return <ChangelogPage />;
    case "v1": return <Landing />;
    case "check": return <CheckPage />;
    case "bot": return <BotPage />;
    default: return <RadiographLanding />;
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
