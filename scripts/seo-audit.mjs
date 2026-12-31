#!/usr/bin/env node
/**
 * ErrorCodeFix Full-Site Technical SEO Audit CLI
 * Zero-dependency SSR audit across every URL in sitemap.xml.
 * Checks: HTTP status, title length & uniqueness, meta description length & uniqueness,
 * canonical, hreflang, og:image/twitter:image, JSON-LD validity, duplicate FAQPage,
 * BreadcrumbList, WebSite schema, DOM H1 count, orphan pages, sitemap parity,
 * noindex query behavior, and 404 standalone behavior.
 */
import fs from "node:fs";
import path from "node:path";
import { renderFixHtml } from "../api/fix.js";

const ROOT = process.cwd();
const ORIGIN = "https://www.errorcodefix.org";
const baseHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const smRoot = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
const smPublic = fs.existsSync(path.join(ROOT, "public", "sitemap.xml"))
  ? fs.readFileSync(path.join(ROOT, "public", "sitemap.xml"), "utf8")
  : null;

const locs = [...smRoot.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim());
const uniqueLocs = [...new Set(locs)];

const metrics = {
  totalSitemapUrls: locs.length,
  uniqueSitemapUrls: uniqueLocs.length,
  sitemapIdentical: smPublic === null ? null : smRoot === smPublic,
  ogImageFileExists: fs.existsSync(path.join(ROOT, "assets", "ecf-social-card.jpg")) && fs.existsSync(path.join(ROOT, "public", "assets", "ecf-social-card.jpg")),
  ogImageUnder300KB: fs.existsSync(path.join(ROOT, "assets", "ecf-social-card.jpg")) && fs.statSync(path.join(ROOT, "assets", "ecf-social-card.jpg")).size <= 300 * 1024,
  non200: 0,
  titleOver60: 0,
  titleMissing: 0,
  descOver160: 0,
  descUnder120: 0,
  canonMismatch: 0,
  missingOgImage: 0,
  missingTwitterImage: 0,
  badJsonLd: 0,
  dupFaq: 0,
  missingBreadcrumbSchema: 0,
  missingWebSiteSchema: 0,
  badDomH1: 0,
  duplicateTitles: 0,
  duplicateDescriptions: 0,
  orphans: 0,
  hreflangReciprocityIssues: 0,
  queryNoindexOk: false,
  dead404Ok: false
};

const samples = {
  titleOver60: [],
  descIssues: [],
  canonMismatch: [],
  badJsonLd: [],
  dupFaq: [],
  missingBreadcrumbSchema: [],
  dupTitles: [],
  dupDescs: [],
  orphans: [],
  badDomH1: [],
  hreflangIssues: []
};

const titles = new Map();
const descs = new Map();
const inbound = new Map(uniqueLocs.map(u => [new URL(u).pathname.replace(/\/+$/, "") || "/", 0]));
const hreflangMap = new Map();

function decodeHtml(s) {
  return String(s || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

for (const url of uniqueLocs) {
  const p = new URL(url).pathname.replace(/\/+$/, "") || "/";
  const html = renderFixHtml(baseHtml, p, {});
  if (!html || /<title>404\b/i.test(html)) {
    metrics.non200++;
    continue;
  }

  // Title
  const tm = html.match(/<title>([\s\S]*?)<\/title>/i);
  const title = tm ? decodeHtml(tm[1].trim()) : "";
  if (!title) metrics.titleMissing++;
  else {
    if (title.length > 60) {
      metrics.titleOver60++;
      if (samples.titleOver60.length < 10) samples.titleOver60.push({ p, len: title.length, title });
    }
    if (!titles.has(title)) titles.set(title, []);
    titles.get(title).push(p);
  }

  // Description
  const dm = html.match(/<meta name="description" content="([^"]*)"/i);
  const desc = dm ? decodeHtml(dm[1].trim()) : "";
  if (desc.length > 160) {
    metrics.descOver160++;
    if (samples.descIssues.length < 10) samples.descIssues.push({ p, len: desc.length, type: "over160" });
  } else if (desc.length < 120) {
    metrics.descUnder120++;
    if (samples.descIssues.length < 10) samples.descIssues.push({ p, len: desc.length, type: "under120" });
  }
  if (!descs.has(desc)) descs.set(desc, []);
  descs.get(desc).push(p);

  // Canonical
  const cm = html.match(/<link rel="canonical" href="([^"]*)"/i);
  const expectedCanon = p === "/" ? `${ORIGIN}/` : `${ORIGIN}${p}`;
  if (!cm || cm[1] !== expectedCanon) {
    metrics.canonMismatch++;
    if (samples.canonMismatch.length < 10) samples.canonMismatch.push({ p, got: cm ? cm[1] : null, expectedCanon });
  }

  // Social images (WhatsApp/Facebook/Threads/X)
  if (!/<meta property="og:image" content="https:\/\/www\.errorcodefix\.org\/assets\/og-share\.jpg"/i.test(html) ||
      !/<meta property="og:image:secure_url" content="https:\/\/www\.errorcodefix\.org\/assets\/og-share\.jpg"/i.test(html) ||
      !/<meta property="og:image:type" content="image\/jpeg"/i.test(html)) {
    metrics.missingOgImage++;
  }
  if (!/<meta name="twitter:image" content="https:\/\/www\.errorcodefix\.org\/assets\/og-share\.jpg"/i.test(html)) {
    metrics.missingTwitterImage++;
  }

  // Hreflang capture
  const hlMatches = [...html.matchAll(/<link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"/gi)];
  if (hlMatches.length) {
    hreflangMap.set(p, hlMatches.map(m => ({ lang: m[1], href: m[2] })));
  }

  // JSON-LD validation
  const ldMatches = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  let faqCount = 0;
  let hasBreadcrumb = false;
  let hasWebSite = false;
  for (const m of ldMatches) {
    try {
      const obj = JSON.parse(m[1]);
      const nodes = Array.isArray(obj["@graph"]) ? obj["@graph"] : [obj];
      for (const n of nodes) {
        if (!n || typeof n !== "object") continue;
        if (n["@type"] === "FAQPage") faqCount++;
        if (n["@type"] === "BreadcrumbList") hasBreadcrumb = true;
        if (n["@type"] === "WebSite") hasWebSite = true;
      }
    } catch (err) {
      metrics.badJsonLd++;
      if (samples.badJsonLd.length < 10) samples.badJsonLd.push({ p, err: String(err.message || err).slice(0, 120) });
    }
  }
  if (faqCount > 1) {
    metrics.dupFaq++;
    if (samples.dupFaq.length < 10) samples.dupFaq.push({ p, faqCount });
  }
  if (p !== "/" && !hasBreadcrumb) {
    metrics.missingBreadcrumbSchema++;
    if (samples.missingBreadcrumbSchema.length < 10) samples.missingBreadcrumbSchema.push(p);
  }
  if (p === "/" && !hasWebSite) {
    metrics.missingWebSiteSchema++;
  }

  // Strip scripts & styles to count real DOM H1s and collect internal links
  const domOnly = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "");
  const h1Count = (domOnly.match(/<h1\b/gi) || []).length;
  if (h1Count !== 1) {
    metrics.badDomH1++;
    if (samples.badDomH1.length < 10) samples.badDomH1.push({ p, h1Count });
  }

  for (const a of domOnly.matchAll(/<a\s[^>]*href="([^"#?]+)(?:[?#][^"]*)?"/gi)) {
    let href = a[1].trim();
    if (href.startsWith(ORIGIN)) href = href.slice(ORIGIN.length) || "/";
    if (!href.startsWith("/")) continue;
    const norm = href.replace(/\/+$/, "") || "/";
    if (norm !== p && inbound.has(norm)) {
      inbound.set(norm, inbound.get(norm) + 1);
    }
  }
}

// Duplicates
for (const [t, arr] of titles) {
  if (arr.length > 1) {
    metrics.duplicateTitles++;
    if (samples.dupTitles.length < 10) samples.dupTitles.push({ title: t, paths: arr });
  }
}
for (const [d, arr] of descs) {
  if (arr.length > 1) {
    metrics.duplicateDescriptions++;
    if (samples.dupDescs.length < 10) samples.dupDescs.push({ desc: d.slice(0, 80), paths: arr });
  }
}

// Orphans (exclude homepage /)
for (const [p, count] of inbound) {
  if (p !== "/" && count === 0) {
    metrics.orphans++;
    if (samples.orphans.length < 15) samples.orphans.push(p);
  }
}

// Hreflang reciprocity check
for (const [p, list] of hreflangMap) {
  for (const { href } of list) {
    const targetPath = new URL(href).pathname.replace(/\/+$/, "") || "/";
    const targetList = hreflangMap.get(targetPath) || [];
    const expectedBack = p === "/" ? `${ORIGIN}/` : `${ORIGIN}${p}`;
    if (!targetList.some(x => x.href === expectedBack)) {
      metrics.hreflangReciprocityIssues++;
      samples.hreflangIssues.push({ from: p, to: targetPath });
    }
  }
}

// Check ?lang=fi&cc=FI noindex, follow + no canonical/hreflang
const qHtml = renderFixHtml(baseHtml, "/", { robotsContent: "noindex, follow" });
metrics.queryNoindexOk =
  /<meta name="robots" content="noindex, follow"/i.test(qHtml) &&
  !/<link[^>]*rel="canonical"/i.test(qHtml) &&
  !/<link[^>]*rel="alternate"[^>]*hreflang=/i.test(qHtml);

// Check dead 404 slug
const d404 = renderFixHtml(baseHtml, "/fix/this-route-definitely-does-not-exist-xyz", {});
metrics.dead404Ok =
  /<title>404\b/i.test(d404) &&
  /<meta name="robots" content="noindex, nofollow"/i.test(d404) &&
  !/rel="canonical"/i.test(d404) &&
  d404.length < 10000;

// Check stale B2B / highIntent lastUpdated dates
const staleCutoff = new Date(Date.now() - 180 * 86400000).toISOString().slice(0, 10);
let staleB2BCount = 0;
const errDir = path.join(ROOT, "src", "data", "b2b", "errors");
if (fs.existsSync(errDir)) {
  for (const f of fs.readdirSync(errDir).filter(x => x.endsWith(".json"))) {
    const list = JSON.parse(fs.readFileSync(path.join(errDir, f), "utf8"));
    for (const e of list) {
      if (e.lastUpdated && /^\d{4}-\d{2}-\d{2}$/.test(e.lastUpdated) && e.lastUpdated < staleCutoff) {
        staleB2BCount++;
      }
    }
  }
}
metrics.staleB2BGuidesOver180d = staleB2BCount;

console.log(JSON.stringify({ metrics, samples }, null, 2));

const criticalFail =
  metrics.non200 > 0 ||
  metrics.badJsonLd > 0 ||
  metrics.dupFaq > 0 ||
  metrics.canonMismatch > 0 ||
  metrics.missingOgImage > 0 ||
  metrics.missingTwitterImage > 0 ||
  metrics.missingBreadcrumbSchema > 0 ||
  metrics.missingWebSiteSchema > 0 ||
  metrics.titleOver60 > 0 ||
  metrics.duplicateTitles > 0 ||
  metrics.duplicateDescriptions > 0 ||
  metrics.orphans > 0 ||
  metrics.badDomH1 > 0 ||
  metrics.hreflangReciprocityIssues > 0 ||
  !metrics.queryNoindexOk ||
  !metrics.dead404Ok ||
  metrics.sitemapIdentical === false ||
  !metrics.ogImageFileExists ||
  !metrics.ogImageUnder300KB;

if (criticalFail) {
  process.exitCode = 1;
}
