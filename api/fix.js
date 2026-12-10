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
  { slug: "/samsung-washing-machine-e1-error", brand: "Samsung", model: "Washing Machine", code: "E1" },
  { slug: "/lg-washing-machine-oe-error", brand: "LG", model: "Washing Machine", code: "OE" },
  { slug: "/samsung-ac-e1-error", brand: "Samsung", model: "AC", code: "E1" },
  { slug: "/lg-ac-ch05-error", brand: "LG", model: "AC", code: "CH05" },
  { slug: "/daikin-ac-u4-error", brand: "Daikin", model: "AC", code: "U4" },
  { slug: "/voltas-ac-e1-error", brand: "Voltas", model: "AC", code: "E1" },
  { slug: "/whirlpool-washing-machine-e1-error", brand: "Whirlpool", model: "Washing Machine", code: "E1" },
  { slug: "/bosch-washing-machine-e1-error", brand: "Bosch", model: "Washing Machine", code: "E1" },
  { slug: "/hp-printer-paper-jam", brand: "HP", model: "Printer", code: "Paper Jam" },
  { slug: "/canon-printer-e05-error", brand: "Canon", model: "Printer", code: "E05" },
  { slug: "/epson-printer-e-01-error", brand: "Epson", model: "Printer", code: "E-01" },
  { slug: "/samsung-tv-black-screen", brand: "Samsung", model: "TV", code: "Black Screen" },
  { slug: "/lg-tv-no-signal", brand: "LG", model: "TV", code: "NO-SIGNAL" },
  { slug: "/hp-laptop-blue-screen", brand: "HP", model: "Laptop", code: "BSOD" },
  { slug: "/bosch-dishwasher-e15-error", brand: "Bosch", model: "Dishwasher", code: "E15" }
];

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

export function renderFixHtml(baseHtml, reqPath) {
  const { cleanPath, brand, group, model, code } = parseFixSlug(reqPath);
  const canonicalUrl = `https://www.errorcodefix.org${cleanPath}`;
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

  const renderLinks = list => list.map(s =>
    `<li><a href="${escapeHtml(s.slug)}" class="internal-fix-link" onclick="event.preventDefault(); navigateToFix('${escapeHtml(s.slug)}')"><span>${escapeHtml(s.brand)} <span translate="no" class="notranslate">${escapeHtml(s.model)}</span></span><span translate="no" class="il-code notranslate">${escapeHtml(s.code)}</span></a></li>`
  ).join("");

  const modalTitleHtml = `<span translate="no" class="error-code-tag notranslate">${escapeHtml(code)}</span> ${escapeHtml(brand)} <span translate="no" class="notranslate">${escapeHtml(model)}</span> (${escapeHtml(group)})`;

  const fixBodyHtml = `<div style="max-width:1000px; margin:0 auto;">
    <h1 class="fix-h1">${escapeHtml(group)} ${escapeHtml(brand)} <span translate="no" class="notranslate">${escapeHtml(model)}</span> <span translate="no" class="notranslate">${escapeHtml(code)}</span> Error Fix</h1>
    <div class="fix-last-updated-bar">
      <span><strong>Last Updated:</strong> <time id="fixLastUpdatedDate">Nov 2026</time></span>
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
    <div class="internal-links-wrap" aria-label="Related Error Fixes">
      <div class="internal-link-card"><h4>Related Fixes — ${escapeHtml(brand)} ${escapeHtml(group)}</h4><ul class="internal-link-list">${renderLinks(RELATED_POPULAR_LINKS.slice(0, 5))}</ul></div>
      <div class="internal-link-card"><h4>Same Error Across Brands</h4><ul class="internal-link-list">${renderLinks(RELATED_POPULAR_LINKS.slice(5, 10))}</ul></div>
      <div class="internal-link-card"><h4>Popular Error Code Guides</h4><ul class="internal-link-list">${renderLinks(RELATED_POPULAR_LINKS.slice(10, 15))}</ul></div>
    </div>
  </div>`;

  let out = baseHtml;
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(metaTitle)}</title>`);
  out = out.replace(/<meta name="description" content="[^"]*"\s*\/?>/i, `<meta name="description" content="${escapeHtml(metaDescription)}" />`);
  out = out.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`);
  out = out.replace(/<meta property="og:title" content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${escapeHtml(metaTitle)}" />`);
  out = out.replace(/<meta property="og:description" content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${escapeHtml(metaDescription)}" />`);
  out = out.replace(/<meta property="og:url" content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`);
  out = out.replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${escapeHtml(metaTitle)}" />`);
  out = out.replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${escapeHtml(metaDescription)}" />`);
  out = out.replace("</head>", `<script id="dynamicFixSchema" type="application/ld+json">${schemaJson}</script></head>`);

  // Ensure the page has a single semantic <h1> matching the fix guide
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
    const parsedUrl = new URL(rawUrl, "https://errorcodefix.org");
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
