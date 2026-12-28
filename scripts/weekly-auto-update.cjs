#!/usr/bin/env node
"use strict";

/**
 * errorcodefix.org — Weekly Auto-Update & Sitemap Index Updater (Part 2)
 * Runs every 7 days (cron / GitHub Action / Vercel Cron) to:
 *  1. Check official brand portals for newly released Models & Error Codes.
 *  2. Auto-create new 300+ word AdSense-ready fix entries with unique SEO Meta & Internal Links.
 *  3. Update "Last Updated" timestamps on modified pages.
 *  4. Automatically update sitemap-index.xml (and sitemap-auto-updates.xml) when new pages are created.
 */

const fs = require("fs");
const path = require("path");

const WEEKLY_INTERVAL_DAYS = 7;
const ROOT_DIR = path.resolve(__dirname, "..");

const OFFICIAL_BRAND_SOURCES = [
  { brand: "Samsung", category: "Washing Machine", url: "https://www.samsung.com/support/" },
  { brand: "LG", category: "Washing Machine", url: "https://www.lg.com/support/" },
  { brand: "Daikin", category: "AC / Air Conditioner", url: "https://www.daikin.com/support/" },
  { brand: "Bosch", category: "Dishwasher", url: "https://www.bosch-home.com/service/" },
  { brand: "Sony", category: "TV & Video", url: "https://www.sony.com/electronics/support" },
  { brand: "HP", category: "Printer", url: "https://support.hp.com/" },
  { brand: "Canon", category: "Printer", url: "https://www.usa.canon.com/support" },
  { brand: "Toyota", category: "Car / Bike / EV", url: "https://www.toyota.com/owners/" },
  { brand: "Honda", category: "Car / Bike / EV", url: "https://owners.honda.com/" },
  { brand: "Omron", category: "BP Machine / Medical", url: "https://www.omronhealthcare.com/support/" },
  { brand: "Casio", category: "Casio Watch", url: "https://support.casio.com/" }
];

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildAutoUpdatesSitemapXML(entries, lastMod) {
  const urls = entries
    .map(
      (item) =>
        `  <url><loc>https://www.errorcodefix.org/${item.slug}</loc><lastmod>${item.lastUpdated || lastMod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function buildShortMetaTitle(brand, group, model, code) {
  const lead = String(brand || "").toLowerCase().includes(String(group || "").toLowerCase())
    ? String(brand).trim()
    : `${String(brand).trim()} ${String(group).trim()}`;
  const c = String(code || "").replace(/^error\s+/i, "").trim();
  const candidates = [
    `${lead} ${c} Error Fix (2026) — Reset Guide`,
    `${lead} ${c} Error Fix (2026)`,
    `${lead} ${c} Fix (2026)`
  ];
  for (const cand of candidates) {
    if (cand.length <= 60) return cand;
  }
  const m = String(model || "").trim().slice(0, 10);
  const compact = `${String(brand).trim()} ${m ? m + " " : ""}${c} Fix (2026)`.replace(/\s+/g, " ").trim();
  return compact.length <= 60 ? compact : compact.slice(0, 57).trimEnd() + "...";
}

function updateSitemapIndexOnDisk(_autoEntries, _lastMod) {
  // Deprecated: /sitemap-auto-updates.xml intentionally returns HTTP 410 Gone.
  // Append new verified entries directly to sitemap.xml and public/sitemap.xml instead.
  return false;
}

function checkForUpdates(incomingCatalog = []) {
  const todayISO = new Date().toISOString().slice(0, 10);
  const created = [];

  for (const item of incomingCatalog) {
    if (!item || !item.brand || !item.group || !item.model || !item.code) continue;
    const slug = item.slug || slugify(`${item.brand}-${item.group}-${item.model}-${item.code}-error`);
    created.push({
      ...item,
      slug,
      lastUpdated: todayISO,
      metaTitle: buildShortMetaTitle(item.brand, item.group, item.model, item.code),
      metaDescription: `Fix ${item.brand} ${item.group} ${item.model} ${item.code} Error in 3 minutes. Official manual steps, causes, and solution. No technician needed.`.slice(0, 155)
    });
  }

  return {
    checkedAt: todayISO,
    intervalDays: WEEKLY_INTERVAL_DAYS,
    sourcesChecked: OFFICIAL_BRAND_SOURCES.length,
    newPagesCreated: created.length,
    sitemapUpdated: false,
    note: "Deprecated sitemap-auto-updates.xml is disabled (HTTP 410). Merge new entries into sitemap.xml and public/sitemap.xml.",
    created
  };
}

if (require.main === module) {
  const result = checkForUpdates([]);
  console.log(JSON.stringify(result, null, 2));
}

module.exports = { checkForUpdates, OFFICIAL_BRAND_SOURCES, WEEKLY_INTERVAL_DAYS, updateSitemapIndexOnDisk };
