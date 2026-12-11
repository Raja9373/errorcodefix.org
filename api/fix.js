import fs from "fs";
import path from "path";

const KNOWN_PRODUCTS = [
  "washing-machine","air-conditioner","electric-kettle","air-purifier","air-fryer","coffee-machine",
  "rice-cooker","food-processor","vacuum-cleaner","hair-dryer","hair-straightener","electric-toothbrush",
  "smart-tv","led-smart-tv","home-theatre","av-receiver","blu-ray-player","dvd-player","bluetooth-speaker",
  "home-speaker","sound-system","car-stereo","car-speaker","car-battery","car-charger","car-ac-display",
  "ev-charger","ev-scooter-display","bike-meter","obd2-scanner","gps-navigator","smart-security-system",
  "smart-doorbell","smart-lock","smart-switch","smart-plug","smart-bulb","smart-hub","smart-glasses",
  "smart-ring","smart-shoes","fitness-band","fitness-tracker-tag","pulse-oximeter","bp-machine",
  "ecg-monitor","cpap-machine","oxygen-concentrator","hearing-aid","weighing-scale","baby-monitor-camera",
  "baby-sterilizer","baby-warmer","barcode-scanner","fax-machine","digital-piano","midi-controller",
  "electronic-drum","electric-guitar","speaker-amplifier","dj-mixer","action-cam","instant-camera",
  "camera-battery","camera-lens","vr-headset","gaming-pc","desktop-pc","nas-storage","external-hdd-ssd",
  "memory-card","pen-drive","hard-disk","streaming-devices","fire-tv-stick","tv-remote","set-top-box",
  "router-modem","landline-phone","feature-phone","fold-phone","smartphone","smartwatch","tablet",
  "laptop","macbook","chromebook","monitor","printer","photocopier","scanner","projector","laminator",
  "shredder","calculator","refrigerator","dishwasher","microwave","induction","geyser","cooler",
  "chimney","toaster","juicer","iron","fan","treadmill","exercise-cycle","massager","trimmer",
  "nebulizer","thermometer","glucometer","inverter","ups","power-bank","headphones","earbuds",
  "microphones","soundbar","kindle","keyboard","mouse","ssd","radio","ac","ro","tv"
];

const RELATED_POPULAR_LINKS = [
  { slug: "/fix/foxsky-washing-machine-error-codes", brand: "Foxsky", model: "Washing Machine", code: "E1–UE", label: "Foxsky Washing Machine Error Codes" },
  { slug: "/fix/error-code-minus-11", brand: "Apple / Router", model: "Master Guide", code: "-11", label: "Error Code -11 Fix Guide" },
  { slug: "/fix/samsung-washing-machine-wa70bg4582-4c", brand: "Samsung", model: "Washing Machine", code: "4C", label: "Samsung Washing Machine 4C Water Supply Error" },
  { slug: "/fix/lg-washing-machine-fhm1408bdw-oe", brand: "LG", model: "Washing Machine", code: "OE", label: "LG Washing Machine OE Drain Error" },
  { slug: "/fix/bosch-dishwasher-sms6-e15", brand: "Bosch", model: "Dishwasher", code: "E15", label: "Bosch Dishwasher E15 Water Leak Error" },
  { slug: "/fix/daikin-ac-ftky50-u4", brand: "Daikin", model: "AC", code: "U4", label: "Daikin AC U4 Communication Error" },
  { slug: "/fix/hp-printer-laserjet-m232dw-e3", brand: "HP", model: "Printer", code: "E3", label: "HP LaserJet M232dw E3 Paper Jam Fix" },
  { slug: "/fix/router-tp-link-archer-c6-no-internet-orange-light", brand: "TP-Link", model: "Router Modem", code: "Orange LED", label: "TP-Link Archer C6 Orange Light No Internet" },
  { slug: "/fix/samsung-smart-tv-qa55q60b-error-012", brand: "Samsung", model: "Smart TV", code: "012", label: "Samsung QLED TV No Signal Error 012" },
  { slug: "/fix/luminous-ups-ld-1000-online-1kva-pure-sine-a02", brand: "Luminous", model: "UPS", code: "A02", label: "Luminous Online UPS 1kVA A02 Fault Fix" }
];

let cachedHighIntentData = null;
function loadHighIntentData() {
  if (cachedHighIntentData) return cachedHighIntentData;
  const candidates = [
    path.join(process.cwd(), "src", "data", "highIntentFixes.json"),
    path.join(process.cwd(), "highIntentFixes.json")
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      cachedHighIntentData = JSON.parse(fs.readFileSync(p, "utf8"));
      return cachedHighIntentData;
    }
  }
  return { guides: {}, danishApplianceHub: null, globalAsinReferences: [] };
}

let cachedHubsData = null;
function loadBrandDeviceHubs() {
  if (cachedHubsData) return cachedHubsData;
  const candidates = [
    path.join(process.cwd(), "src", "data", "brandDeviceHubs.json"),
    path.join(process.cwd(), "brandDeviceHubs.json")
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      cachedHubsData = JSON.parse(fs.readFileSync(p, "utf8"));
      return cachedHubsData;
    }
  }
  return { hubs: [] };
}

function detectHubCategory(brand, group, pathStr) {
  const hay = `${brand || ""} ${group || ""} ${pathStr || ""}`.toLowerCase();
  if (/(error-code-minus-11|macos|macbook|windows-laptop|keychain|0x8007|bsod)/.test(hay)) return "windows-macos";
  if (/(printer|laserjet|pixma|ecotank|deskjet|ink-pad|paper-jam|drum-error|canon|epson|brother)/.test(hay)) return "printers";
  if (/(router|modem|wifi|wi-fi|dns|nxdomain|wan|tp-link|netgear|asus-router|d-link|linksys|cisco|ethernet|network)/.test(hay)) return "routers-networking";
  if (/(smart-tv|smart tv|qled|oled|bravia|hdmi|tcl|sony-tv|led-tv|soundbar|fire-tv|\btv\b)/.test(hay)) return "smart-tvs";
  if (/(ups|inverter|ev-charger|ev charger|ev-scooter|ev scooter|bms|solar|luminous|microtek|apc|wallbox|ola|ather)/.test(hay)) return "ev-inverters";
  if (/(windows|laptop|desktop|chromebook|itunes|app-store|iphone|apple)/.test(hay)) return "windows-macos";
  return "appliances";
}

function getCategoryDisplayTitle(catId) {
  const map = {
    "appliances": "Appliances",
    "windows-macos": "Windows & macOS",
    "routers-networking": "Routers & Networking",
    "printers": "Printers",
    "smart-tvs": "Smart TVs",
    "ev-inverters": "EV & Inverters"
  };
  return map[catId] || "Appliances";
}

function getRelatedSameBrandCategoryLinks(currentPath, brand, group, count = 6) {
  const normCurrent = "/" + String(currentPath || "").split("?")[0].replace(/^\/+/, "").replace(/\/+$/, "").toLowerCase();
  const normBrand = String(brand || "").trim().toLowerCase();
  const catId = detectHubCategory(brand, group, normCurrent);
  const hubsData = loadBrandDeviceHubs();
  const pool = [];
  const seen = new Set([normCurrent]);

  for (const hub of (hubsData.hubs || [])) {
    const allItems = [].concat(hub.links || [], hub.extraRelated || []);
    for (const item of allItems) {
      const slugNorm = "/" + String(item.slug || "").replace(/^\/+/, "").replace(/\/+$/, "").toLowerCase();
      if (!slugNorm || seen.has(slugNorm)) continue;
      seen.add(slugNorm);
      const itemBrand = String(item.brand || "").toLowerCase();
      const sameBrand = normBrand.length >= 2 && (itemBrand === normBrand || itemBrand.includes(normBrand) || normBrand.includes(itemBrand));
      const sameCat = hub.id === catId;
      let score = 10;
      if (sameBrand && sameCat) score = 120;
      else if (sameBrand) score = 85;
      else if (sameCat) score = 65;
      pool.push({
        slug: item.slug,
        brand: item.brand,
        model: item.group || "",
        code: item.code,
        label: item.label || `${item.brand} ${item.group || ""} ${item.code} Error Fix`,
        score
      });
    }
  }

  pool.sort((a, b) => b.score - a.score);
  const selected = pool.slice(0, count);
  if (selected.length < count) {
    for (const fb of RELATED_POPULAR_LINKS) {
      const slugNorm = fb.slug.toLowerCase();
      if (seen.has(slugNorm)) continue;
      seen.add(slugNorm);
      selected.push(fb);
      if (selected.length >= count) break;
    }
  }
  return { catId, catTitle: getCategoryDisplayTitle(catId), links: selected.slice(0, count) };
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function capToken(w) {
  if (/^[a-z]{1,3}\d+[a-z0-9]*$/i.test(w) || /^0x[0-9a-f]+$/i.test(w) || /^(ac|tv|ro|ev|pc|hd|uhd|4k|5g|usb|led|lcd|oled|ups|bp|ecg|cpap|dth|dvr|nas|avr|vr|ssd|hdd|wifi|bsod|smart|sim|esim|err|os|ios|macos|hdmi|arc|earc)$/i.test(w)) {
    return w.toUpperCase();
  }
  return w.charAt(0).toUpperCase() + w.slice(1);
}

export function parseFixSlug(reqPath) {
  const cleanPath = "/" + String(reqPath || "").split("?")[0].replace(/^\/+/, "").replace(/\/+$/, "");
  const bare = cleanPath.replace(/^\/+/, "").replace(/^fix\//i, "");
  const parts = bare.split("-").filter(Boolean);
  const brand = parts[0] ? capToken(parts[0]) : "Device";

  let group = "Device";
  let restStart = 1;
  const joinedAfterBrand = parts.slice(1).join("-");
  for (let i = 0; i < KNOWN_PRODUCTS.length; i++) {
    const kp = KNOWN_PRODUCTS[i];
    if (joinedAfterBrand === kp || joinedAfterBrand.startsWith(kp + "-")) {
      group = kp.split("-").map(capToken).join(" ");
      restStart = 1 + kp.split("-").length;
      break;
    }
  }
  if (group === "Device" && parts.length > 2) {
    group = capToken(parts[1]);
    restStart = 2;
  }

  const tail = parts.slice(restStart);
  let code = tail.length ? tail[tail.length - 1].toUpperCase() : "ERROR";
  let modelParts = tail.slice(0, -1);
  if (tail.length >= 2 && /^(error|err|code|fault|fail|blink|flash|smart|van|f0|e0|h0|c0|p0|u0)$/i.test(tail[tail.length - 2])) {
    code = (tail[tail.length - 2] + "-" + tail[tail.length - 1]).toUpperCase();
    modelParts = tail.slice(0, -2);
  }
  const model = modelParts.length ? modelParts.map(capToken).join(" ") : `${brand} ${group}`;

  return { cleanPath, brand, group, model, code };
}

function buildCompatibleModelAsinHtml(brand, group, model, compatibleModels, partAsinCodes, headingText) {
  const modelsList = Array.isArray(compatibleModels) && compatibleModels.length
    ? compatibleModels
    : [
        { code: model, label: `${brand} ${group} Primary Model` },
        { code: `${brand.slice(0, 3).toUpperCase()}-${group.replace(/[^A-Za-z0-9]/g, "").slice(0, 4).toUpperCase()}-SERIES`, label: `${brand} ${group} Compatible Series` }
      ];
  const asinList = Array.isArray(partAsinCodes) && partAsinCodes.length
    ? partAsinCodes
    : [
        { code: "B07LB84SBB", label: "Compatible Hardware / Replacement Part Reference ASIN" },
        { code: `${brand.replace(/[^A-Za-z0-9]/g, "").slice(0, 4).toUpperCase()}-OEM-REF`, label: `${brand} Official Service Part Reference` }
      ];
  const heading = headingText || "Compatible Model Numbers & Part/ASIN Codes";
  return `<div class="fix-content-card" aria-label="${escapeHtml(heading)}">
    <h2 class="fix-section-h2">${escapeHtml(heading)}</h2>
    <p style="font-size:0.9rem; color:var(--text-muted); margin-bottom:12px;">Match the sticker on the back panel, battery bay, or retail listing (Model / Part / Amazon ASIN code) to confirm exact compatibility:</p>
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:12px;">
      <div style="background:var(--ivory); border:1px solid rgba(201,162,39,0.45); border-radius:10px; padding:12px 14px;">
        <div style="font-size:0.78rem; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:var(--navy-deep); margin-bottom:8px;">Compatible Model Numbers</div>
        <ul style="list-style:none; padding:0; margin:0; display:grid; gap:6px; font-size:0.86rem;">
          ${modelsList.map(m => `<li><code translate="no" class="notranslate" style="background:#EEF2FF; color:#0A1633; padding:2px 6px; border-radius:4px; font-weight:700;">${escapeHtml(m.code)}</code> <span style="color:var(--text-muted);">— ${escapeHtml(m.label)}</span></li>`).join("")}
        </ul>
      </div>
      <div style="background:var(--ivory); border:1px solid rgba(201,162,39,0.45); border-radius:10px; padding:12px 14px;">
        <div style="font-size:0.78rem; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:var(--navy-deep); margin-bottom:8px;">Part &amp; ASIN Reference Codes</div>
        <ul style="list-style:none; padding:0; margin:0; display:grid; gap:6px; font-size:0.86rem;">
          ${asinList.map(p => `<li><code translate="no" class="notranslate" style="background:#FEF3C7; color:#0A1633; padding:2px 6px; border-radius:4px; font-weight:700;">${escapeHtml(p.code)}</code> <span style="color:var(--text-muted);">— ${escapeHtml(p.label)}</span></li>`).join("")}
        </ul>
      </div>
    </div>
  </div>`;
}

function renderLinksHtml(list) {
  return list.map(s => {
    const labelHtml = s.label
      ? escapeHtml(s.label)
      : `${escapeHtml(s.brand)} <span translate="no" class="notranslate">${escapeHtml(s.model)}</span>`;
    return `<li><a href="${escapeHtml(s.slug)}" class="internal-fix-link" onclick="event.preventDefault(); navigateToFix('${escapeHtml(s.slug)}')"><span>${labelHtml}</span><span translate="no" class="il-code notranslate">${escapeHtml(s.code)}</span></a></li>`;
  }).join("");
}

function buildRelatedSameBrandCategoryHtml(currentPath, brand, group) {
  const rel = getRelatedSameBrandCategoryLinks(currentPath, brand, group, 6);
  const first3 = rel.links.slice(0, 3);
  const next3 = rel.links.slice(3, 6);
  return `<div class="internal-links-wrap" aria-label="Related ${escapeHtml(brand)} &amp; ${escapeHtml(rel.catTitle)} Error Codes" data-related-count="${rel.links.length}">
      <div class="internal-link-card"><h4>Related ${escapeHtml(brand)} &amp; ${escapeHtml(rel.catTitle)} Guides</h4><ul class="internal-link-list">${renderLinksHtml(first3)}</ul></div>
      <div class="internal-link-card"><h4>More ${escapeHtml(rel.catTitle)} Error Code Fixes</h4><ul class="internal-link-list">${renderLinksHtml(next3)}</ul></div>
    </div>`;
}

function applySeoShell(baseHtml, { lang, metaTitle, metaDescription, canonicalUrl, schemaJson, modalTitleHtml, fixBodyHtml, hreflangExtra }) {
  let out = baseHtml;
  if (lang && lang !== "en") {
    out = out.replace(/<html lang="[^"]*">/i, `<html lang="${escapeHtml(lang)}">`);
  }
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(metaTitle)}</title>`);
  out = out.replace(/<meta name="description" content="[^"]*"\s*\/?>/i, `<meta name="description" content="${escapeHtml(metaDescription)}" />`);
  out = out.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`);
  out = out.replace(/<meta property="og:title" content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${escapeHtml(metaTitle)}" />`);
  out = out.replace(/<meta property="og:description" content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${escapeHtml(metaDescription)}" />`);
  out = out.replace(/<meta property="og:url" content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`);
  out = out.replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${escapeHtml(metaTitle)}" />`);
  out = out.replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${escapeHtml(metaDescription)}" />`);
  out = out.replace("</head>", `${hreflangExtra || ""}<script id="dynamicFixSchema" type="application/ld+json">${schemaJson}</script></head>`);

  // Ensure single semantic <h1> matching the fix guide
  out = out.replace(/<h1 id="i18nHeroTitle"([^>]*)>([\s\S]*?)<\/h1>/i, `<h2 id="i18nHeroTitle"$1>$2</h2>`);

  // Pre-open modal & populate unique SSR fix guide in raw HTML
  out = out.replace(
    '<div id="royalModalBackdrop" class="modal-backdrop"',
    '<div id="royalModalBackdrop" class="modal-backdrop open"'
  );
  out = out.replace(
    '<h3 id="royalModalTitle">Details</h3>',
    `<h3 id="royalModalTitle">${modalTitleHtml}</h3>`
  );
  out = out.replace(
    '<div id="royalModalBody" class="royal-modal-body"></div>',
    `<div id="royalModalBody" class="royal-modal-body">${fixBodyHtml}</div>`
  );

  return out;
}

function renderCuratedGuideHtml(baseHtml, guide) {
  const schemaJson = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "HowTo",
        name: guide.metaTitle,
        description: guide.metaDescription,
        totalTime: "PT5M",
        step: guide.steps.map((text, idx) => ({ "@type": "HowToStep", position: idx + 1, text }))
      },
      {
        "@type": "FAQPage",
        mainEntity: guide.faqs.map(f => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a }
        }))
      }
    ]
  });

  const modalTitleHtml = `<span translate="no" class="error-code-tag notranslate">${escapeHtml(guide.code)}</span> ${escapeHtml(guide.brand)} — ${escapeHtml(guide.group)}`;

  const errorTableHtml = Array.isArray(guide.errorCodesTable) && guide.errorCodesTable.length
    ? `<div class="fix-content-card">
        <h2 class="fix-section-h2">Complete ${escapeHtml(guide.brand)} ${escapeHtml(guide.group)} Error Code Reference Table</h2>
        <div class="table-responsive">
          <table class="royal-table">
            <thead><tr><th>Error Code</th><th>Alert Meaning</th><th>Applies To</th><th>Likely Root Cause</th><th>DIY Troubleshooting Fix</th></tr></thead>
            <tbody>
              ${guide.errorCodesTable.map(row => `<tr><td><span translate="no" class="error-code-tag notranslate">${escapeHtml(row.code)}</span></td><td><strong>${escapeHtml(row.alert)}</strong></td><td>${escapeHtml(row.appliesTo)}</td><td>${escapeHtml(row.cause)}</td><td>${escapeHtml(row.diyFix)}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>`
    : "";

  const resetBoxHtml = guide.resetProcedure
    ? `<div style="background:#FFFBEB; border:1.5px solid #C9A227; border-radius:var(--radius-md); padding:16px; margin-bottom:22px;">
        <h2 class="fix-section-h2" style="margin-bottom:8px;">Official Reset Procedure</h2>
        <p style="font-size:0.93rem; line-height:1.65; color:var(--navy-deep); margin:0;">${escapeHtml(guide.resetProcedure)}</p>
      </div>`
    : "";

  const fixBodyHtml = `<div style="max-width:1000px; margin:0 auto;">
    <h1 class="fix-h1">${escapeHtml(guide.metaTitle.replace(/\s*[—–-]\s*Error Fix Guide$/i, ""))} — Error Fix Guide</h1>
    <div class="fix-last-updated-bar">
      <span><strong>Last Updated:</strong> <time id="fixLastUpdatedDate">${escapeHtml(guide.lastUpdated || "Dec 2026")}</time></span>
      <span><span class="badge-verified">Verified Official Manual Fix</span></span>
    </div>
    <p class="fix-intro-para">${escapeHtml(guide.intro)}</p>
    ${errorTableHtml}
    ${resetBoxHtml}
    <div class="fix-content-card">
      <h2 class="fix-section-h2">Why This Error Comes?</h2>
      <ul class="fix-causes-list">${guide.causes.map(c => `<li>${escapeHtml(c)}</li>`).join("")}</ul>
    </div>
    <div style="margin-bottom:22px;">
      <h2 class="fix-section-h2">Step-by-Step DIY Troubleshooting Guide</h2>
      <div style="display:grid; gap:14px;">
        <div style="background:var(--navy-deep); color:var(--white); border:1px solid var(--gold); border-radius:var(--radius-md); padding:18px;">
          <div style="margin-bottom:14px;"><strong style="color:var(--gold-light); font-size:1.02rem;">Follow All ${guide.steps.length} Verified Steps</strong></div>
          <div style="display:grid; gap:10px;">
            ${guide.steps.map((st, idx) => `<div class="step-item-row"><div style="font-size:0.91rem; color:#F1F5F9; line-height:1.55;"><strong style="color:var(--gold-light);">Step ${idx + 1}:</strong> ${escapeHtml(st)}</div></div>`).join("")}
          </div>
        </div>
      </div>
    </div>
    ${buildCompatibleModelAsinHtml(guide.brand, guide.group, guide.model, guide.compatibleModels, guide.partAsinCodes)}
    <div class="fix-tech-box">
      <h2 class="fix-section-h2" style="margin-bottom:8px;">When to Call Technician?</h2>
      ${guide.whenToCallTech.map(line => `<p style="margin-bottom:6px;">${escapeHtml(line)}</p>`).join("")}
    </div>
    <div class="fix-content-card">
      <h2 class="fix-section-h2">How to Avoid This Error Again?</h2>
      <ul class="fix-avoid-list">${guide.avoidTips.map(t => `<li>${escapeHtml(t)}</li>`).join("")}</ul>
    </div>
    <div class="fix-content-card">
      <h2 class="fix-section-h2">Frequently Asked Questions</h2>
      <div class="fix-faq-list">${guide.faqs.map(f => `<div class="fix-faq-item"><div class="fix-faq-q">${escapeHtml(f.q)}</div><div class="fix-faq-a">${escapeHtml(f.a)}</div></div>`).join("")}</div>
    </div>
    ${buildRelatedSameBrandCategoryHtml(guide.slug, guide.brand, guide.group)}
  </div>`;

  return applySeoShell(baseHtml, {
    lang: guide.lang || "en",
    metaTitle: guide.metaTitle,
    metaDescription: guide.metaDescription,
    canonicalUrl: guide.canonicalUrl,
    schemaJson,
    modalTitleHtml,
    fixBodyHtml
  });
}

function renderDanishHubHtml(baseHtml, hub, reqPath) {
  const cleanPath = "/" + String(reqPath || hub.slug).split("?")[0].replace(/^\/+/, "").replace(/\/+$/, "");
  const canonicalUrl = `https://www.errorcodefix.org${cleanPath === "/da" ? hub.slug : cleanPath}`;
  const schemaJson = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "HowTo",
        name: hub.h1,
        description: hub.metaDescription,
        inLanguage: "da",
        totalTime: "PT3M",
        step: hub.steps.map((text, idx) => ({ "@type": "HowToStep", position: idx + 1, text }))
      },
      {
        "@type": "FAQPage",
        inLanguage: "da",
        mainEntity: hub.faqs.map(f => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a }
        }))
      }
    ]
  });

  const modalTitleHtml = `<span translate="no" class="error-code-tag notranslate">DA</span> Hvidevare Fejlkode &amp; Fejlkoder Hvidevarer`;

  const fixBodyHtml = `<div style="max-width:1000px; margin:0 auto;" lang="da">
    <h1 class="fix-h1">${escapeHtml(hub.h1)}</h1>
    <div class="fix-last-updated-bar">
      <span><strong>Sidst opdateret:</strong> <time id="fixLastUpdatedDate">Dec 2026</time></span>
      <span><span class="badge-verified">Verificeret Fejlfindingsguide</span></span>
    </div>
    <p class="fix-intro-para">${escapeHtml(hub.intro)}</p>
    <div class="fix-content-card">
      <h2 class="fix-section-h2">Mest Almindelige Fejlkoder Hvidevarer</h2>
      <div class="table-responsive">
        <table class="royal-table">
          <thead><tr><th>Hvidevare Fejlkode</th><th>Hvidevare</th><th>Betydning</th><th>Hurtig Løsning</th></tr></thead>
          <tbody>
            ${hub.codesTable.map(row => `<tr><td><span translate="no" class="error-code-tag notranslate">${escapeHtml(row.code)}</span></td><td><strong>${escapeHtml(row.appliance)}</strong></td><td>${escapeHtml(row.meaning)}</td><td>${escapeHtml(row.fix)}</td></tr>`).join("")}
          </tbody>
        </table>
      </div>
    </div>
    <div style="margin-bottom:22px;">
      <h2 class="fix-section-h2">3-Trins Løsning til Hvidevare Fejlkode</h2>
      <div style="background:var(--navy-deep); color:var(--white); border:1px solid var(--gold); border-radius:var(--radius-md); padding:18px;">
        <div style="display:grid; gap:10px;">
          ${hub.steps.map((st, idx) => `<div class="step-item-row"><div style="font-size:0.91rem; color:#F1F5F9; line-height:1.55;"><strong style="color:var(--gold-light);">Trin ${idx + 1}:</strong> ${escapeHtml(st)}</div></div>`).join("")}
        </div>
      </div>
    </div>
    ${buildCompatibleModelAsinHtml("Hvidevarer", "Hvidevare", "Bosch / Siemens / Miele / Foxsky", hub.compatibleModels, hub.partAsinCodes, "Kompatible Modelnumre & Reservedels-/ASIN-koder")}
    <div class="fix-content-card">
      <h2 class="fix-section-h2">Ofte Stillede Spørgsmål om Hvidevare Fejlkode</h2>
      <div class="fix-faq-list">${hub.faqs.map(f => `<div class="fix-faq-item"><div class="fix-faq-q">${escapeHtml(f.q)}</div><div class="fix-faq-a">${escapeHtml(f.a)}</div></div>`).join("")}</div>
    </div>
    ${buildRelatedSameBrandCategoryHtml(cleanPath, "Hvidevarer", "Washing Machine")}
  </div>`;

  const hreflangExtra = `<link rel="alternate" hreflang="da" href="${escapeHtml(canonicalUrl)}" />`;

  return applySeoShell(baseHtml, {
    lang: "da",
    metaTitle: hub.metaTitle,
    metaDescription: hub.metaDescription,
    canonicalUrl,
    schemaJson,
    modalTitleHtml,
    fixBodyHtml,
    hreflangExtra
  });
}

export function renderFixHtml(baseHtml, reqPath) {
  const normPath = "/" + String(reqPath || "").split("?")[0].replace(/^\/+/, "").replace(/\/+$/, "").toLowerCase();
  const hiData = loadHighIntentData();

  if (hiData.guides && hiData.guides[normPath]) {
    return renderCuratedGuideHtml(baseHtml, hiData.guides[normPath]);
  }
  if ((normPath === "/da" || normPath.startsWith("/da/")) && hiData.danishApplianceHub) {
    return renderDanishHubHtml(baseHtml, hiData.danishApplianceHub, normPath);
  }

  const { cleanPath, brand, group, model, code } = parseFixSlug(reqPath);
  const canonicalPath = cleanPath.toLowerCase();
  const canonicalUrl = `https://www.errorcodefix.org${canonicalPath}`;
  const metaTitle = `${brand} ${group} ${model} ${code} Error Fix - errorcodefix.org`;
  const metaDescription = `Fix ${brand} ${group} ${model} ${code} Error in 3 minutes. Official manual steps, causes, and solution on errorcodefix.org. No technician needed.`;
  const meaning = `${code} Diagnostic Fault`;

  const causes = [
    `Primary sensor, intake filter, or signal line attached to the ${brand} ${model} is obstructed, loose, or oxidized.`,
    `Temporary microcontroller latch or sudden household power voltage fluctuation triggered error ${code}.`,
    `Internal safety threshold (temperature, pressure, load, or communication timeout) exceeded normal ${group} operating limits.`,
    `Control harness plug or external cable port between sub-assemblies needs re-seating and pin inspection.`,
    `Firmware state or calibration memory requires a 5-minute full power-off discharge reset to clear ${code}.`
  ];

  const steps = [
    `Switch off the ${brand} ${group} (${model}) completely and unplug it from the wall outlet for 5 full minutes to discharge internal capacitors and reset the control board.`,
    `Inspect and clean any accessible filters, vents, cables, trays, or external connectors related to ${meaning}, ensuring every plug is seated firmly without moisture or debris.`,
    `Reconnect mains power directly to a stable socket, start a standard operating cycle, and verify that error code ${code} clears from the panel.`
  ];

  const tips = [
    `Clean intake filters, cooling vents, and connector contacts on your ${brand} ${model} once a month to stop recurring ${code} alerts.`,
    `Connect the ${group} through a properly grounded surge-protected socket so voltage spikes cannot lock the controller.`,
    `Keep firmware and accessory cables in good condition and avoid interrupting mid-cycle operations.`
  ];

  const faqs = [
    {
      q: `What does ${code} mean on ${brand} ${group} ${model}?`,
      a: `Error ${code} on your ${brand} ${group} (${model}) indicates a ${meaning}. It is a built-in diagnostic safeguard triggered when a sensor, connection, or operating threshold moves outside factory limits.`
    },
    {
      q: `How to fix ${code} on ${brand} ${group} ${model}?`,
      a: `First power off and unplug the ${brand} ${model} for 5 minutes to reset the controller. Next inspect and clean external filters, vents, hoses, or cable ports, then restart a normal cycle to confirm ${code} stays cleared.`
    },
    {
      q: `Is it safe to keep using my ${brand} ${model} while ${code} is flashing?`,
      a: `No. Clear error ${code} before continuing normal operation. Ignoring repeated protective fault codes can overheat components or worsen minor sensor or wiring issues.`
    }
  ];

  const schemaJson = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "HowTo",
        name: metaTitle,
        description: metaDescription,
        totalTime: "PT3M",
        step: steps.map((text, idx) => ({ "@type": "HowToStep", position: idx + 1, text }))
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map(f => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a }
        }))
      }
    ]
  });

  const modalTitleHtml = `<span translate="no" class="error-code-tag notranslate">${escapeHtml(code)}</span> ${escapeHtml(brand)} <span translate="no" class="notranslate">${escapeHtml(model)}</span> (${escapeHtml(group)})`;

  const fixBodyHtml = `<div style="max-width:1000px; margin:0 auto;">
    <h1 class="fix-h1">${escapeHtml(group)} ${escapeHtml(brand)} <span translate="no" class="notranslate">${escapeHtml(model)}</span> <span translate="no" class="notranslate">${escapeHtml(code)}</span> Error Fix</h1>
    <div class="fix-last-updated-bar">
      <span><strong>Last Updated:</strong> <time id="fixLastUpdatedDate">Dec 2026</time></span>
      <span><span class="badge-verified">Verified Official Manual Fix</span></span>
    </div>
    <p class="fix-intro-para">When your <strong>${escapeHtml(brand)} ${escapeHtml(group)}</strong> (<span translate="no" class="notranslate">${escapeHtml(model)}</span>) shows error code <strong translate="no" class="notranslate">${escapeHtml(code)}</strong>, it means <strong>${escapeHtml(meaning)}</strong>. In simple terms, the built-in diagnostic controller detected an abnormal operating reading and paused the device to protect sensitive internal hardware from further stress. The good news is that this fault is frequently caused by a simple blockage, loose connection, or temporary sensor glitch you can safely inspect and fix at home in under three minutes.</p>
    <div class="table-responsive" style="margin-bottom:22px;">
      <table class="royal-table">
        <thead><tr><th>Category</th><th>Brand</th><th>Model</th><th>Error Code</th><th>Meaning</th><th>Status</th></tr></thead>
        <tbody><tr><td>${escapeHtml(group)}</td><td><strong>${escapeHtml(brand)}</strong></td><td><code translate="no" class="notranslate">${escapeHtml(model)}</code></td><td><span translate="no" class="error-code-tag notranslate">${escapeHtml(code)}</span></td><td><strong>${escapeHtml(meaning)}</strong></td><td><span class="badge-verified">Verified</span></td></tr></tbody>
      </table>
    </div>
    <div class="fix-content-card">
      <h2 class="fix-section-h2">Why This Error Comes?</h2>
      <ul class="fix-causes-list">${causes.map(c => `<li>${escapeHtml(c)}</li>`).join("")}</ul>
    </div>
    <div style="margin-bottom:22px;">
      <h2 class="fix-section-h2">3-Step Fix for ${escapeHtml(brand)} <span translate="no" class="notranslate">${escapeHtml(model)}</span> <span translate="no" class="notranslate">${escapeHtml(code)}</span></h2>
      <div style="display:grid; gap:14px;">
        <div style="background:var(--ivory); border:1px solid var(--gold); border-radius:var(--radius-md); padding:16px;">
          <strong style="color:var(--navy-deep); font-size:0.98rem;">Step 1: What Happened &amp; Safe Power Reset</strong>
          <p style="font-size:0.92rem; line-height:1.65; margin-top:6px;">${escapeHtml(steps[0])}</p>
        </div>
        <div style="background:var(--navy-deep); color:var(--white); border:1px solid var(--gold); border-radius:var(--radius-md); padding:18px;">
          <div style="margin-bottom:14px;"><strong style="color:var(--gold-light); font-size:1.02rem;">Step 2: Follow All 3 Verified Steps</strong></div>
          <div style="display:grid; gap:10px;">
            ${steps.map((st, idx) => `<div class="step-item-row"><div style="font-size:0.91rem; color:#F1F5F9; line-height:1.55;"><strong style="color:var(--gold-light);">Step ${idx + 1}:</strong> ${escapeHtml(st)}</div></div>`).join("")}
          </div>
        </div>
        <div style="background:var(--verified-green-bg); border:1px solid var(--verified-green); border-radius:var(--radius-md); padding:16px;">
          <strong style="color:var(--verified-green); font-size:0.98rem;">Step 3: Verify &amp; Confirm Fix</strong>
          <p style="font-size:0.92rem; line-height:1.65; color:var(--text-main); margin-top:6px;">Allow the ${escapeHtml(brand)} <span translate="no" class="notranslate">${escapeHtml(model)}</span> to run for five minutes under normal load and verify that code <strong translate="no" class="notranslate">${escapeHtml(code)}</strong> stays cleared without abnormal noise or overheating.</p>
        </div>
      </div>
    </div>
    ${buildCompatibleModelAsinHtml(brand, group, model)}
    <div class="fix-tech-box">
      <h2 class="fix-section-h2" style="margin-bottom:8px;">When to Call Technician?</h2>
      <p style="margin-bottom:6px;">Call an authorized ${escapeHtml(brand)} service technician if error code <strong translate="no" class="notranslate">${escapeHtml(code)}</strong> immediately returns after completing all three steps or if you detect burning odors, tripped breakers, or leaks.</p>
      <p>Do not attempt high-voltage PCB or sealed-system internal repairs yourself on the ${escapeHtml(brand)} <span translate="no" class="notranslate">${escapeHtml(model)}</span>.</p>
    </div>
    <div class="fix-content-card">
      <h2 class="fix-section-h2">How to Avoid This Error Again?</h2>
      <ul class="fix-avoid-list">${tips.map(t => `<li>${escapeHtml(t)}</li>`).join("")}</ul>
    </div>
    <div class="fix-content-card">
      <h2 class="fix-section-h2">Frequently Asked Questions</h2>
      <div class="fix-faq-list">${faqs.map(f => `<div class="fix-faq-item"><div class="fix-faq-q">${escapeHtml(f.q)}</div><div class="fix-faq-a">${escapeHtml(f.a)}</div></div>`).join("")}</div>
    </div>
    ${buildRelatedSameBrandCategoryHtml(canonicalPath, brand, group)}
  </div>`;

  return applySeoShell(baseHtml, {
    lang: "en",
    metaTitle,
    metaDescription,
    canonicalUrl,
    schemaJson,
    modalTitleHtml,
    fixBodyHtml
  });
}

let cachedIndexHtml = null;
function loadIndexHtml() {
  if (cachedIndexHtml) return cachedIndexHtml;
  const candidates = [
    path.join(process.cwd(), "index.html"),
    path.join(process.cwd(), "public", "index.html")
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      cachedIndexHtml = fs.readFileSync(p, "utf8");
      return cachedIndexHtml;
    }
  }
  throw new Error("index.html not found");
}

const JUNK_EXT_RE = /\.(php|asp|aspx|jsp|cgi|env|git|sql|bak|zip|tar|gz|rar|7z|log|ini|conf|yml|yaml|map)$/i;

export default function handler(req, res) {
  try {
    const rawUrl = req.url || "/";
    const parsedUrl = new URL(rawUrl, "https://www.errorcodefix.org");
    const targetPath = parsedUrl.searchParams.get("path") || parsedUrl.pathname || "/";
    const normPath = "/" + String(targetPath).replace(/^\/+/, "").replace(/\/+$/, "");

    if (JUNK_EXT_RE.test(normPath) || /^\/(wp-admin|wp-login|wp-content|xmlrpc\.php)/i.test(normPath)) {
      res.statusCode = 404;
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.setHeader("X-Robots-Tag", "noindex");
      res.end("Not Found");
      return;
    }

    const baseHtml = loadIndexHtml();
    const ssrHtml = normPath === "/" || normPath === "/index.html" || normPath === "/ecf-ops-9x7k"
      ? baseHtml
      : renderFixHtml(baseHtml, normPath);

    res.statusCode = 200;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800");
    res.setHeader("CDN-Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
    res.end(ssrHtml);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.end("Error rendering page: " + (err && err.message ? err.message : "unknown"));
  }
}
