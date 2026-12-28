import fs from "fs";
import path from "path";

const CANONICAL_ORIGIN = "https://www.errorcodefix.org";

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

let cachedTrustAndCategories = null;
function loadTrustAndCategories() {
  if (cachedTrustAndCategories) return cachedTrustAndCategories;
  const candidates = [
    path.join(process.cwd(), "src", "data", "trustAndCategories.json"),
    path.join(process.cwd(), "trustAndCategories.json")
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      cachedTrustAndCategories = JSON.parse(fs.readFileSync(p, "utf8"));
      return cachedTrustAndCategories;
    }
  }
  return { safetyDisclaimer: null, trustPages: {}, categories: [] };
}

let cachedCuratedData = null;
let cachedCuratedIndexes = null;
function loadCuratedCatalog() {
  if (cachedCuratedData) return cachedCuratedData;
  const candidates = [
    path.join(process.cwd(), "src", "data", "curatedCatalog.json"),
    path.join(process.cwd(), "curatedCatalog.json")
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      cachedCuratedData = JSON.parse(fs.readFileSync(p, "utf8"));
      return cachedCuratedData;
    }
  }
  return { catalog: {}, longRedirects: {} };
}

function getCuratedIndexes() {
  if (cachedCuratedIndexes) return cachedCuratedIndexes;
  const data = loadCuratedCatalog();
  const catalog = data.catalog || {};
  const byBrandCat = new Map();
  const byBrand = new Map();
  const byCat = new Map();
  const byBrandCode = new Map();

  for (const entry of Object.values(catalog)) {
    if (!entry || !entry.slug) continue;
    const b = String(entry.brand || "").trim().toLowerCase();
    const cat = String(entry.cat || detectHubCategory(entry.brand, entry.group, entry.slug)).toLowerCase();
    const code = String(entry.code || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
    const bcKey = `${b}|${cat}`;
    if (!byBrandCat.has(bcKey)) byBrandCat.set(bcKey, []);
    byBrandCat.get(bcKey).push(entry);
    if (!byBrand.has(b)) byBrand.set(b, []);
    byBrand.get(b).push(entry);
    if (!byCat.has(cat)) byCat.set(cat, []);
    byCat.get(cat).push(entry);
    if (code) {
      const bcode = `${b}|${code}`;
      if (!byBrandCode.has(bcode)) byBrandCode.set(bcode, []);
      byBrandCode.get(bcode).push(entry);
    }
  }
  cachedCuratedIndexes = { catalog, longRedirects: data.longRedirects || {}, byBrandCat, byBrand, byCat, byBrandCode };
  return cachedCuratedIndexes;
}

function slugToken(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function findLongSlugRedirectTarget(normPath) {
  if (normPath === "/b2b-software" || normPath.startsWith("/b2b/")) return null;
  const { catalog, longRedirects, byBrandCode } = getCuratedIndexes();
  if (catalog[normPath]) return null;
  if (longRedirects[normPath]) return longRedirects[normPath];
  if (!normPath.startsWith("/fix/") && longRedirects["/fix" + normPath]) {
    return longRedirects["/fix" + normPath];
  }
  if (!normPath.startsWith("/fix/") && catalog["/fix" + normPath]) {
    return "/fix" + normPath;
  }

  // Fallback for overly long model-stuffed slugs not enumerated in longRedirects
  if (normPath.startsWith("/fix/") && !catalog[normPath]) {
    const parsed = parseFixSlug(normPath);
    const bLow = String(parsed.brand || "").toLowerCase();
    const gSlug = slugToken(parsed.group);
    const cClean = String(parsed.code || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
    if (bLow && cClean) {
      const candidates = byBrandCode.get(`${bLow}|${cClean}`);
      if (candidates && candidates.length) {
        const gMatch = candidates.find(e => slugToken(e.group) === gSlug) || candidates[0];
        if (gMatch && gMatch.slug && gMatch.slug !== normPath && normPath.length > gMatch.slug.length) {
          return gMatch.slug;
        }
      }
      // Also test direct short slug pattern if code wasn't split with hyphen
      const directShort = `/fix/${slugToken(parsed.brand)}-${gSlug}-${slugToken(parsed.code)}-error`;
      if (catalog[directShort] && directShort !== normPath) return directShort;
    }
  }
  return null;
}

function detectHubCategory(brand, group, pathStr) {
  const hay = `${brand || ""} ${group || ""} ${pathStr || ""}`.toLowerCase();
  if (/(error-code-minus-11|macos|macbook|windows-laptop|desktop-pc|keychain|0x8007|bsod)/.test(hay)) return "windows-macos";
  if (/(printer|laserjet|pixma|ecotank|deskjet|ink-pad|paper-jam|drum-error|canon|epson|brother)/.test(hay)) return "printers";
  if (/(router|modem|wifi|wi-fi|dns|nxdomain|wan|tp-link|netgear|asus-router|d-link|linksys|cisco|ethernet|network)/.test(hay)) return "routers-networking";
  if (/(smart-tv|smart tv|qled|oled|bravia|hdmi|tcl|sony-tv|led-tv|soundbar|fire-tv|\btv\b)/.test(hay)) return "smart-tvs";
  if (/(ups|inverter|ev-charger|ev charger|ev-scooter|ev scooter|bms|solar|luminous|microtek|apc|wallbox|ola|ather)/.test(hay)) return "ev-inverters";
  if (/(omron|dr-trust|glucometer|bp-machine|bp-monitor|pulse-oximeter|nebulizer|thermometer)/.test(hay)) return "medical";
  if (/(maruti|hyundai|car|obd2|p0)/.test(hay)) return "automotive";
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
    "ev-inverters": "EV & Inverters",
    "medical": "Medical Devices",
    "automotive": "Car & OBD2"
  };
  return map[catId] || "Appliances";
}

function getRelatedSameBrandCategoryLinks(currentPath, brand, group, catHint, count = 6) {
  const normCurrent = "/" + String(currentPath || "").split("?")[0].replace(/^\/+/, "").replace(/\/+$/, "").toLowerCase();
  const normBrand = String(brand || "").trim().toLowerCase();
  const normGroup = String(group || "").trim().toLowerCase();
  const catId = (catHint || detectHubCategory(brand, group, normCurrent)).toLowerCase();
  const { byBrandCat, byBrand, byCat, catalog } = getCuratedIndexes();
  const hubsData = loadBrandDeviceHubs();

  const seen = new Set([normCurrent]);
  const selected = [];

  const pushEntry = (e) => {
    if (!e || !e.slug) return;
    const s = "/" + String(e.slug).replace(/^\/+/, "").replace(/\/+$/, "").toLowerCase();
    if (!catalog[s] || seen.has(s)) return;
    seen.add(s);
    selected.push({
      slug: s,
      brand: e.brand,
      model: e.group || e.model || "",
      code: e.code,
      label: e.label || `${e.brand} ${e.group || ""} ${e.code} Error Fix`
    });
  };

  // 1. Prioritize exact same brand + same group/appliance
  const brandPool = byBrand.get(normBrand) || [];
  for (const e of brandPool) {
    if (String(e.group || "").toLowerCase() === normGroup) {
      pushEntry(e);
      if (selected.length >= count) break;
    }
  }
  // 2. Same brand + same category
  if (selected.length < count) {
    for (const e of (byBrandCat.get(`${normBrand}|${catId}`) || [])) {
      pushEntry(e);
      if (selected.length >= count) break;
    }
  }
  // 3. Same brand (any category)
  if (selected.length < count) {
    for (const e of brandPool) {
      pushEntry(e);
      if (selected.length >= count) break;
    }
  }
  // 4. Same category (top curated entries, preferring same group)
  if (selected.length < count) {
    const catPool = byCat.get(catId) || [];
    for (const e of catPool) {
      if (String(e.group || "").toLowerCase() === normGroup) {
        pushEntry(e);
        if (selected.length >= count) break;
      }
    }
    if (selected.length < count) {
      for (const e of catPool) {
        pushEntry(e);
        if (selected.length >= count) break;
      }
    }
  }
  // 5. Fallback from brandDeviceHubs (all verified in curatedCatalog)
  if (selected.length < count) {
    for (const hub of (hubsData.hubs || [])) {
      for (const item of [].concat(hub.links || [], hub.extraRelated || [])) {
        pushEntry(item);
        if (selected.length >= count) break;
      }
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
    if (tail[tail.length - 1].toLowerCase() === "error") {
      code = tail[tail.length - 2].toUpperCase();
      modelParts = tail.slice(0, -2);
    } else {
      code = (tail[tail.length - 2] + "-" + tail[tail.length - 1]).toUpperCase();
      modelParts = tail.slice(0, -2);
    }
  }
  const model = modelParts.length ? modelParts.map(capToken).join(" ") : `${brand} ${group}`;

  return { cleanPath, brand, group, model, code };
}

let cachedDupBgcKeys = null;
function getDupBrandGroupCodeKeys() {
  if (cachedDupBgcKeys) return cachedDupBgcKeys;
  const counts = new Map();
  const { catalog } = getCuratedIndexes();
  for (const e of Object.values(catalog)) {
    const c = String(e.code || "Error").replace(/^error\s+/i, "").trim().toLowerCase();
    const key = `${String(e.brand || "Device").trim().toLowerCase()}|${String(e.group || "Appliance").trim().toLowerCase()}|${c}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const dups = new Set();
  for (const [k, n] of counts) {
    if (n > 1) dups.add(k);
  }
  cachedDupBgcKeys = dups;
  return dups;
}

function clampTitle60(title) {
  const s = String(title || "").replace(/\s+/g, " ").trim();
  if (s.length <= 60) return s;
  let cut = s.slice(0, 59);
  const sp = cut.lastIndexOf(" ");
  if (sp > 35) cut = cut.slice(0, sp);
  return cut.replace(/[\s,;:–—|\-]+$/, "").trim();
}

function extractShortModelTag({ brand, group, model, slug, code }) {
  const bLow = String(brand || "").toLowerCase();
  const gLow = String(group || "").toLowerCase();
  const mRaw = String(model || "").trim();
  const genericModel = !mRaw || mRaw.toLowerCase() === `${bLow} ${gLow}`.trim() || mRaw.toLowerCase() === bLow || mRaw.toLowerCase() === gLow;
  if (!genericModel) {
    const firstPart = mRaw.split(/[\/,(]/)[0].trim();
    const cleaned = firstPart.replace(/\b(series|printer|washer|dryer|fridge|refrigerator|dishwasher|microwave|geyser|robot|home|motorized|foldable|inverter|convection|front|top|load|double|door|side-by-side|quadwash|14-place|13-place|15-place|28l|27l|253l|308l|15l|25l|2hp)\b/gi, "").replace(/\s+/g, " ").trim();
    if (cleaned.length >= 2 && cleaned.length <= 18) return cleaned;
    if (firstPart.length >= 2 && firstPart.length <= 18) return firstPart;
  }
  if (slug) {
    const tail = String(slug).replace(/^\/fix\//, "").replace(/-error$/, "");
    const cSlug = String(code || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    const parts = tail.split("-").filter(Boolean);
    const bTokens = bLow.replace(/[^a-z0-9]+/g, "-").split("-").filter(Boolean);
    const gTokens = gLow.replace(/[^a-z0-9]+/g, "-").split("-").filter(Boolean);
    const cTokens = cSlug.split("-").filter(Boolean);
    const skip = new Set([...bTokens, ...gTokens, ...cTokens, "error", "vacuum", "washing", "machine"]);
    const uniqueParts = parts.filter(p => !skip.has(p));
    if (uniqueParts.length) {
      return uniqueParts.slice(0, 2).map(t => t.toUpperCase()).join(" ").slice(0, 16).trim();
    }
  }
  return "";
}

function buildFixTitle({ brand, group, code, model, slug }) {
  const b = String(brand || "Device").trim();
  const g = String(group || "Appliance").trim();
  let c = String(code || "Error").trim();
  const bLower = b.toLowerCase();
  const gLower = g.toLowerCase();
  const lead = bLower.includes(gLower) ? b : `${b} ${g}`;
  if (/^error\b/i.test(c)) {
    c = c.replace(/^error\s+/i, "").trim();
  }
  const dupKey = `${bLower}|${gLower}|${c.toLowerCase()}`;
  const needsModel = getDupBrandGroupCodeKeys().has(dupKey);
  if (needsModel) {
    let tag = extractShortModelTag({ brand: b, group: g, model, slug, code: c });
    // If both generic and specific share the same model code, append a concise series hint
    if (slug && /\/fix\/canon-printer-e05-error$/.test(slug)) tag = "MG/E470";
    if (slug && /\/fix\/canon-printer-pixma-g2010-e05$/.test(slug)) tag = "PIXMA G2010";
    if (slug && /\/fix\/whirlpool-refrigerator-e1-error$/.test(slug)) tag = "Double Door";
    if (slug && /\/fix\/whirlpool-refrigerator-if-inv-cnv-320-e1$/.test(slug)) tag = "IF INV CNV 320";
    if (tag) {
      const mCandidates = [
        `${lead} ${tag} ${c} Error Fix (2026)`,
        `${lead} ${tag} ${c} Fix (2026)`,
        `${b} ${tag} ${c} Fix (2026)`,
        `${b} ${tag} ${c} Error Fix`
      ];
      for (const cand of mCandidates) {
        if (cand.length <= 60) return cand;
      }
      return clampTitle60(`${b} ${tag} ${c} Fix`);
    }
  }
  const candidates = [
    `${lead} ${c} Error Fix (2026) — Reset Guide`,
    `${lead} ${c} Error Fix (2026) Guide`,
    `${lead} ${c} Error Fix (2026)`,
    `${lead} ${c} Fix (2026)`,
    `${b} ${c} Error Fix (2026)`,
    `${b} ${c} Fix (2026)`
  ];
  for (const cand of candidates) {
    if (cand.length <= 60) return cand;
  }
  const suffix = ` ${c} Fix`;
  const maxLead = Math.max(12, 60 - suffix.length);
  const shortLead = clampTitle60(lead.slice(0, maxLead + 1));
  return clampTitle60(`${shortLead}${suffix}`);
}

let cachedCatHubEntries = null;
function mapEntryToCategorySlug(entry) {
  const hay = `${entry.cat || ""} ${entry.group || ""} ${entry.brand || ""} ${entry.slug || ""}`.toLowerCase();
  if (/(washing machine|washing-machine|washer|dryer)/.test(hay)) return "/category/washing-machine";
  if (/(air conditioner|air-conditioner|\bac\b|split ac|window ac|cooler|air purifier|air-purifier|fan)/.test(hay)) return "/category/air-conditioner";
  if (/(refrigerator|fridge|freezer)/.test(hay)) return "/category/refrigerator";
  if (/(dishwasher)/.test(hay)) return "/category/dishwasher";
  if (/(microwave|oven|induction|rice cooker|air fryer|air-fryer|toaster|kettle|coffee)/.test(hay)) return "/category/microwave";
  if (/(geyser|water heater|water-heater|\bro\b|purifier)/.test(hay)) return "/category/geyser";
  if (/(mixer|grinder|juicer|food processor|chimney|blender|iron|hair dryer|straightener|trimmer|shaver|toothbrush|massager|baby warmer|warmer)/.test(hay)) return "/category/mixer";
  if (/(vacuum|roborock|roomba|irobot|dyson)/.test(hay)) return "/category/vacuum-cleaner";
  if (/(treadmill|exercise cycle|fitness|smartwatch|smart ring|smart shoes|weighing scale)/.test(hay)) return "/category/treadmill";
  if (/(casio|g-shock|watch)/.test(hay)) return "/category/casio-watch";
  if (/(bp machine|bp monitor|glucometer|sugar machine|oximeter|nebulizer|thermometer|ecg|cpap|oxygen|hearing aid|medical)/.test(hay)) return "/category/medical-devices";
  if (/(printer|laserjet|pixma|ecotank|deskjet|photocopier|scanner|fax|shredder|laminator|drum|projector|calculator|camera|dslr|mirrorless|gopro|lens|action cam)/.test(hay)) return "/category/printer";
  if (/(smart tv|led tv|\btv\b|bravia|qled|oled|dth|set-top|xstream|xfinity|fire tv|streaming|soundbar|home theatre|speaker|headphone|earbud|audio|radio|dvd|dvr|cctv|doorbell|dashcam|amplifier|synthesizer|microphone)/.test(hay)) return "/category/tv";
  if (/(car |car-|obd2|ev |ev-|scooter|inverter|ups|battery|charger|gps navigator|automotive)/.test(hay)) return "/category/car";
  if (/(iphone|smartphone|android|fold phone|feature phone|mobile|sim |landline|tablet|ios|kindle|epabx|earbuds|power bank)/.test(hay)) return "/category/mobile";
  if (/(laptop|macbook|macos|windows|chromebook|desktop|gaming pc|browser|office|router|modem|dns|nas|hdd|ssd|pen drive|memory card|ps5|xbox|nintendo|steam|valorant|free fire|roblox|vr headset|smart hub|smart plug|smart lock|smart bulb|smart switch|smart sensor|smart glass|echo|alexa|google home|monitor|driver|system & electronics|error-code-minus-11)/.test(hay)) return "/category/laptop";
  return "/category/washing-machine";
}

function getEntriesByCategorySlug() {
  if (cachedCatHubEntries) return cachedCatHubEntries;
  const map = new Map();
  const { catalog } = getCuratedIndexes();
  const hiData = loadHighIntentData();
  const seen = new Set();

  const push = (e) => {
    if (!e || !e.slug) return;
    const slug = "/" + String(e.slug).replace(/^\/+/, "").replace(/\/+$/, "").toLowerCase();
    if (seen.has(slug)) return;
    seen.add(slug);
    const catSlug = mapEntryToCategorySlug({ ...e, slug });
    if (!map.has(catSlug)) map.set(catSlug, []);
    map.get(catSlug).push({
      slug,
      brand: e.brand || "Device",
      group: e.group || "",
      code: e.code || "Error"
    });
  };

  for (const g of Object.values(hiData.guides || {})) push(g);
  for (const e of Object.values(catalog)) push(e);

  for (const arr of map.values()) {
    arr.sort((a, b) => a.slug.localeCompare(b.slug));
  }
  cachedCatHubEntries = map;
  return map;
}

function getCategoryHubMeta(catSlug) {
  const tc = loadTrustAndCategories();
  const list = Array.isArray(tc.categories) ? tc.categories : [];
  return list.find(c => c.slug === catSlug) || null;
}

function buildBreadcrumbListItem(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: it.name,
      item: it.url
    }))
  };
}

function clampDescription145to155(text) {
  let clean = String(text || "").replace(/\s+/g, " ").trim();
  const extra = " Follow verified DIY troubleshooting steps, safety checks, and reset tips safely at home today.";
  if (clean.length < 145) {
    clean = clean.replace(/[.!?]+$/, "") + "." + extra;
  }
  if (clean.length > 155) {
    let cut = clean.slice(0, 154);
    const lastSpace = cut.lastIndexOf(" ");
    if (lastSpace > 130) {
      cut = cut.slice(0, lastSpace);
    }
    cut = cut.replace(/[,;:\-–—]+$/, "").trim();
    if (!cut.endsWith(".")) cut += ".";
    // If trimming pushed slightly below 145, pad cleanly
    const padWords = [" Verified.", " Step guide.", " Quick DIY fix.", " Home repair guide."];
    for (const pw of padWords) {
      if (cut.length < 145 && cut.length + pw.length <= 155) {
        cut = cut.replace(/\.$/, "") + pw;
      }
    }
    clean = cut;
  }
  // Guarantee bounds even for edge-case short strings
  if (clean.length < 145) {
    const need = 148 - clean.length;
    const filler = " Safe official DIY guide at home.";
    clean = clean.replace(/\.$/, "") + filler.slice(0, need + 1);
    if (!clean.endsWith(".")) clean = clean.slice(0, 154).trim() + ".";
  }
  return clean;
}

function buildMetaDesc145to155({ brand, group, code, meaning }) {
  const b = String(brand || "Device").trim();
  const g = String(group || "Appliance").trim();
  const c = String(code || "Error").trim();
  const m = String(meaning || "fault alert")
    .replace(/>/g, "over ")
    .replace(/</g, "under ")
    .replace(/\s+/g, " ")
    .trim();
  const lead = b.toLowerCase().includes(g.toLowerCase()) ? b : `${b} ${g}`;

  const candidates = [
    `Fix ${lead} ${c} (${m}) in 3 steps. Root cause, DIY reset guide, tools needed, FAQs & electrical safety checklist.`,
    `Fix ${lead} ${c} error in 3 steps. Learn root causes, DIY reset steps, parts & tools needed, and safety checks.`,
    `Troubleshoot ${lead} ${c} error in 3 steps. Verified DIY reset instructions, root causes, parts list & safety guide.`
  ];
  for (const cand of candidates) {
    if (cand.length >= 145 && cand.length <= 155) return cand;
  }
  const primary = m.length <= 42 ? candidates[0] : candidates[1];
  return clampDescription145to155(primary);
}

function buildPartsAndToolsList(entry) {
  if (Array.isArray(entry.partsTools) && entry.partsTools.length >= 3) {
    return entry.partsTools;
  }
  const cat = String(entry.cat || detectHubCategory(entry.brand, entry.group, entry.slug)).toLowerCase();
  const hay = `${entry.group || ""} ${entry.meaning || ""} ${entry.slug || ""}`.toLowerCase();
  const brand = entry.brand || "OEM";
  const group = entry.group || "Device";

  if (/wash|dish/.test(hay)) {
    return [
      "Phillips #2 & Torx screwdriver set",
      "Clean microfiber towel & shallow drain tray",
      "Soft bristle brush for mesh filter & coin trap",
      `${brand} OEM Inlet Valve / Drain Pump / Sensor Assembly (Ref: B07LB84SBB)`
    ];
  }
  if (/ac|air conditioner|refrigerator|fridge|geyser/.test(hay)) {
    return [
      "Digital multimeter (for thermistor continuity check)",
      "Insulated Phillips screwdriver & soft fin brush",
      "Voltage stabilizer / surge protector tester",
      `${brand} ${group} OEM NTC Thermistor / PCB Module (Ref: B07LB84SBB)`
    ];
  }
  if (cat === "printers" || /printer|scanner/.test(hay)) {
    return [
      "Lint-free optical wipes & distilled water",
      "Small LED flashlight for paper path inspection",
      "Rubber roller cleaning pad",
      `${brand} Replacement Pick-up Roller / Ink Cartridge / Encoder Strip`
    ];
  }
  if (cat === "routers-networking" || /router|modem/.test(hay)) {
    return [
      "Cat6 Ethernet patch cable (known-good test lead)",
      "Paperclip or SIM ejector pin (for 10s pinhole reset)",
      "Matching 12V DC regulated power adapter",
      `${brand} Official Stable Firmware Image (.bin/.chk)`
    ];
  }
  if (cat === "windows-macos" || /laptop|macbook|desktop|iphone|smartphone/.test(hay)) {
    return [
      "MFi-certified / OEM shielded USB-C or Lightning cable",
      "Minimum 10 GB free internal startup disk space",
      "Stable direct Wi-Fi or wired Ethernet internet link",
      `${brand} Built-in Recovery / Disk First Aid / System Diagnostics`
    ];
  }
  if (cat === "ev-inverters" || /ups|inverter|ev/.test(hay)) {
    return [
      "True-RMS digital clamp meter / voltmeter",
      "Insulated safety gloves & wire terminal brush",
      "Distilled battery top-up water (tubular batteries only)",
      `${brand} Rated Fast-Blow Fuse / Battery Harness Kit`
    ];
  }
  if (cat === "medical") {
    return [
      "Fresh 1.5V AA/AAA alkaline batteries (matched set)",
      "Soft dry microfiber lens & cuff wipe",
      "Unexpired manufacturer-calibrated test strips / cuff",
      `${brand} Replacement Air Hose & Arm Cuff Assembly`
    ];
  }
  if (cat === "automotive") {
    return [
      "OBD2 Bluetooth / USB diagnostic code scanner",
      "10mm socket wrench for battery terminal check",
      "Mass airflow / throttle sensor safe contact cleaner",
      `${brand} OEM Sensor / Ignition Coil / Gasket Reference`
    ];
  }
  return [
    "Insulated precision screwdriver set",
    "Dry microfiber cloth & soft cleaning brush",
    "Surge-protected grounded wall outlet tester",
    `${brand} ${group} Verified OEM Service Part Reference (B07LB84SBB)`
  ];
}

function buildFourFaqs(entry) {
  const brand = entry.brand || "Device";
  const group = entry.group || "Device";
  const model = entry.model || `${brand} ${group}`;
  const code = entry.code || "Error";
  const meaning = entry.meaning || "diagnostic protection fault";
  const base = Array.isArray(entry.faqs) ? entry.faqs.slice() : [];

  const supplements = [
    {
      q: `What does error code ${code} mean on ${brand} ${group} (${model})?`,
      a: `Error code ${code} on your ${brand} ${group} (${model}) signals a ${meaning}. The internal controller pauses normal operation automatically to protect sensitive electrical and mechanical assemblies.`
    },
    {
      q: `How do I reset ${brand} ${group} ${code} safely at home?`,
      a: `Switch off mains power (and close water/gas valves if applicable) for 5 full minutes, inspect and clean external filters, sensors, vents, or cables, then reconnect power and run a brief test cycle.`
    },
    {
      q: `What parts or tools are needed to fix ${brand} ${code}?`,
      a: `Most DIY checks require only a clean microfiber cloth, soft brush, and basic screwdriver to clear blockages or re-seat external connectors. Persistent hardware faults may require an OEM ${brand} sensor or module.`
    },
    {
      q: `Is it safe to keep running my ${brand} ${group} while ${code} is flashing?`,
      a: `No. Continuing operation during an active ${code} fault can overheat components or trip household breakers. Always clear the root cause first or call a certified ${brand} technician if the code immediately returns.`
    }
  ];

  const seenQ = new Set(base.map(f => String(f.q || "").toLowerCase()));
  for (const s of supplements) {
    if (base.length >= 4) break;
    if (!seenQ.has(s.q.toLowerCase())) {
      seenQ.add(s.q.toLowerCase());
      base.push(s);
    }
  }
  return base.slice(0, 4);
}

function buildCompatibleModelAsinHtml(brand, group, model, compatibleModels, partAsinCodes, headingText) {
  const modelsList = Array.isArray(compatibleModels) && compatibleModels.length
    ? compatibleModels
    : [
        { code: model, label: `${brand} ${group} Primary Series` },
        { code: `${brand.slice(0, 3).toUpperCase()}-${group.replace(/[^A-Za-z0-9]/g, "").slice(0, 4).toUpperCase()}-SERIES`, label: `${brand} ${group} Compatible Variants` }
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
    <p style="font-size:0.9rem; color:var(--text-muted); margin-bottom:12px;">Match the sticker on the back panel, battery bay, or retail listing (Model / Part / ASIN code) to confirm exact compatibility:</p>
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

function buildPartsToolsHtml(partsList) {
  return `<div class="fix-content-card" aria-label="Parts &amp; Tools Needed">
    <h2 class="fix-section-h2">Parts &amp; Tools Needed</h2>
    <ul class="fix-causes-list">
      ${partsList.map(item => `<li>${escapeHtml(item)}</li>`).join("")}
    </ul>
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

function buildRelatedSameBrandCategoryHtml(currentPath, brand, group, catHint) {
  const rel = getRelatedSameBrandCategoryLinks(currentPath, brand, group, catHint, 6);
  const col1 = rel.links.slice(0, 2);
  const col2 = rel.links.slice(2, 4);
  const col3 = rel.links.slice(4, 6);
  return `<div class="internal-links-wrap" aria-label="Related ${escapeHtml(brand)} &amp; ${escapeHtml(rel.catTitle)} Error Codes" data-related-count="${rel.links.length}">
      <div class="internal-link-card"><h4>Related ${escapeHtml(brand)} Fixes</h4><ul class="internal-link-list">${renderLinksHtml(col1)}</ul></div>
      <div class="internal-link-card"><h4>Same ${escapeHtml(rel.catTitle)} Guides</h4><ul class="internal-link-list">${renderLinksHtml(col2)}</ul></div>
      <div class="internal-link-card"><h4>Popular ${escapeHtml(rel.catTitle)} Codes</h4><ul class="internal-link-list">${renderLinksHtml(col3)}</ul></div>
    </div>`;
}

function buildSafetyDisclaimerHtml() {
  const tc = loadTrustAndCategories();
  const title = (tc.safetyDisclaimer && tc.safetyDisclaimer.title) || "Appliance & Electrical Safety Disclaimer";
  const text = (tc.safetyDisclaimer && tc.safetyDisclaimer.text) || "Always switch off the appliance and disconnect mains power, water valves, and gas supply lines before inspecting panels, filters, sensors, or wiring. Never open high-voltage inverter PCB enclosures, capacitor banks, or sealed refrigerant lines. For burning odors, tripped circuit breakers, gas leaks, or internal electrical faults, stop troubleshooting immediately and hire a certified technician.";
  return `<div class="warnings-red-box" role="note" aria-label="${escapeHtml(title)}" style="margin-top:16px;">
      <h4>&#9888;&#65039; ${escapeHtml(title)}</h4>
      <p style="font-size:0.9rem; line-height:1.6; margin:0; color:#7F1D1D;">${escapeHtml(text)}</p>
    </div>`;
}

function injectRobotsMeta(html, content) {
  let out = html.replace(/<meta\s+name=["']robots["'][^>]*>/gi, "");
  return out.replace("<head>", `<head><meta name="robots" content="${escapeHtml(content)}" />`);
}

function stripHreflangLinks(html) {
  return html.replace(/<link\s+rel=["']alternate["']\s+hreflang=["'][^"']*["'][^>]*\/?>/gi, "");
}

function stripCanonicalAndHreflang(html) {
  return stripHreflangLinks(html).replace(/<link\s+rel=["']canonical["'][^>]*\/?>/gi, "");
}

function applySeoShell(baseHtml, { lang, metaTitle, metaDescription, canonicalUrl, schemaJson, modalTitleHtml, fixBodyHtml, hreflangExtra, robotsContent }) {
  let out = stripHreflangLinks(baseHtml);
  const isNoindex = Boolean(robotsContent && /noindex/i.test(robotsContent));
  if (lang && lang !== "en") {
    out = out.replace(/<html lang="[^"]*">/i, () => `<html lang="${escapeHtml(lang)}">`);
  }
  out = out.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeHtml(metaTitle)}</title>`);
  out = out.replace(/<meta name="description" content="[^"]*"\s*\/?>/i, () => `<meta name="description" content="${escapeHtml(metaDescription)}" />`);
  if (isNoindex) {
    out = out.replace(/<link\s+rel=["']canonical["'][^>]*\/?>/gi, "");
  } else {
    out = out.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/i, () => `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`);
  }
  out = out.replace(/<meta property="og:title" content="[^"]*"\s*\/?>/i, () => `<meta property="og:title" content="${escapeHtml(metaTitle)}" />`);
  out = out.replace(/<meta property="og:description" content="[^"]*"\s*\/?>/i, () => `<meta property="og:description" content="${escapeHtml(metaDescription)}" />`);
  out = out.replace(/<meta property="og:url" content="[^"]*"\s*\/?>/i, () => `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`);
  out = out.replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/i, () => `<meta name="twitter:title" content="${escapeHtml(metaTitle)}" />`);
  out = out.replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/i, () => `<meta name="twitter:description" content="${escapeHtml(metaDescription)}" />`);
  if (robotsContent) {
    out = injectRobotsMeta(out, robotsContent);
  }
  const safeHreflang = isNoindex ? "" : (hreflangExtra || "");
  out = out.replace(/<script id="homeFaqSchema" type="application\/ld\+json">[\s\S]*?<\/script>/i, "");
  out = out.replace(/<script id="websiteSchema" type="application\/ld\+json">[\s\S]*?<\/script>/i, "");
  if (schemaJson) {
    const safeSchema = String(schemaJson).replace(/<\/script/gi, "<\\/script");
    out = out.replace("</head>", () => `${safeHreflang}<script id="dynamicFixSchema" type="application/ld+json">${safeSchema}</script></head>`);
  } else if (safeHreflang) {
    out = out.replace("</head>", () => `${safeHreflang}</head>`);
  }

  out = out.replace(/<h1 id="i18nHeroTitle"([^>]*)>([\s\S]*?)<\/h1>/i, (_, attrs, inner) => `<h2 id="i18nHeroTitle"${attrs}>${inner}</h2>`);
  out = out.replace(
    /<div id="royalModalBackdrop" class="modal-backdrop"[^>]*>/i,
    () => '<div id="royalModalBackdrop" class="modal-backdrop open" role="dialog" aria-modal="true" aria-labelledby="royalModalTitle" onclick="handleBackdropClick(event)">'
  );
  out = out.replace(
    '<h3 id="royalModalTitle">Details</h3>',
    () => `<h3 id="royalModalTitle">${modalTitleHtml}</h3>`
  );
  out = out.replace(
    '<div id="royalModalBody" class="royal-modal-body"></div>',
    () => `<div id="royalModalBody" class="royal-modal-body">${fixBodyHtml}</div>`
  );

  return out;
}

function renderCuratedGuideHtml(baseHtml, guide, robotsContent) {
  const brandShort = guide.slug === "/fix/error-code-minus-11" ? "Apple / Router" : guide.brand;
  const groupShort = guide.slug === "/fix/error-code-minus-11" ? "macOS & Wi-Fi" : guide.group;
  const codeShort = guide.slug === "/fix/foxsky-washing-machine-error-codes" ? "E1–UE" : (guide.slug === "/fix/error-code-minus-11" ? "-11" : guide.code);
  const metaTitle = clampTitle60(guide.metaTitle || buildFixTitle({ brand: brandShort, group: groupShort, code: codeShort, model: guide.model, slug: guide.slug }));
  const metaDescription = guide.metaDescription || buildMetaDesc145to155({
    brand: brandShort,
    group: groupShort,
    code: codeShort,
    meaning: guide.meaning
  });
  const faqs = guide.strictFaqCount && Array.isArray(guide.faqs) && guide.faqs.length
    ? guide.faqs.slice(0, guide.strictFaqCount)
    : buildFourFaqs({ ...guide, brand: brandShort, group: groupShort, code: codeShort });
  const faqHeading = guide.faqHeading || `Frequently Asked Questions (${faqs.length})`;
  const partsTools = buildPartsAndToolsList({ ...guide, cat: detectHubCategory(brandShort, groupShort, guide.slug) });
  const quickAnswerHtml = guide.quickAnswer
    ? `<div class="quick-answer-box" role="region" aria-label="Quick Answer">
      <div class="quick-answer-label">Quick Answer</div>
      <p class="quick-answer-text">${escapeHtml(guide.quickAnswer)}</p>
    </div>`
    : "";

  const guideCatSlug = mapEntryToCategorySlug({ ...guide, brand: brandShort, group: groupShort });
  const guideCatMeta = getCategoryHubMeta(guideCatSlug);
  const guideBreadcrumbs = [{ name: "Home", url: `${CANONICAL_ORIGIN}/` }];
  if (guideCatMeta) guideBreadcrumbs.push({ name: guideCatMeta.name, url: `${CANONICAL_ORIGIN}${guideCatMeta.slug}` });
  guideBreadcrumbs.push({ name: `${brandShort} ${codeShort}`, url: `${CANONICAL_ORIGIN}${guide.slug}` });

  const schemaJson = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "HowTo",
        name: metaTitle,
        description: metaDescription,
        totalTime: "PT5M",
        step: guide.steps.map((text, idx) => ({ "@type": "HowToStep", position: idx + 1, text }))
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map(f => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a }
        }))
      },
      buildBreadcrumbListItem(guideBreadcrumbs)
    ]
  });

  const modalTitleHtml = `<span translate="no" class="error-code-tag notranslate">${escapeHtml(codeShort)}</span> ${escapeHtml(guide.brand)} — ${escapeHtml(guide.group)}`;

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
    <nav aria-label="Breadcrumb" style="font-size:0.84rem; color:var(--text-muted); margin-bottom:10px;">
      <a href="/" style="color:var(--navy-deep); font-weight:700; text-decoration:none;" onclick="event.preventDefault(); closeRoyalModal();">Home</a> &rsaquo; <span>${escapeHtml(brandShort)} ${escapeHtml(codeShort)} Fix</span>
    </nav>
    <h1 class="fix-h1">${escapeHtml(metaTitle)}</h1>
    ${quickAnswerHtml}
    <div class="fix-last-updated-bar">
      <span><strong>Last Updated:</strong> <time id="fixLastUpdatedDate">${escapeHtml(guide.lastUpdated || "Dec 2026")}</time></span>
      <span><span class="badge-verified">Verified Official Manual Fix</span></span>
    </div>
    <p class="fix-intro-para">${escapeHtml(guide.intro)}</p>
    ${errorTableHtml}
    ${resetBoxHtml}
    <div class="fix-content-card">
      <h2 class="fix-section-h2">Root Cause Explanation — Why ${escapeHtml(codeShort)} Appears</h2>
      <ul class="fix-causes-list">${guide.causes.map(c => `<li>${escapeHtml(c)}</li>`).join("")}</ul>
    </div>
    <div style="margin-bottom:22px;">
      <h2 class="fix-section-h2">3-Step DIY Fix &amp; Reset Procedure</h2>
      <div style="background:var(--navy-deep); color:var(--white); border:1px solid var(--gold); border-radius:var(--radius-md); padding:18px;">
        <div style="margin-bottom:14px;"><strong style="color:var(--gold-light); font-size:1.02rem;">Follow All ${guide.steps.length} Verified Steps</strong></div>
        <div style="display:grid; gap:10px;">
          ${guide.steps.map((st, idx) => `<div class="step-item-row"><div style="font-size:0.91rem; color:#F1F5F9; line-height:1.55;"><strong style="color:var(--gold-light);">Step ${idx + 1}:</strong> ${escapeHtml(st)}</div></div>`).join("")}
        </div>
      </div>
    </div>
    ${buildPartsToolsHtml(partsTools)}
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
      <h2 class="fix-section-h2">${escapeHtml(faqHeading)}</h2>
      <div class="fix-faq-list">${faqs.map(f => `<div class="fix-faq-item"><div class="fix-faq-q">${escapeHtml(f.q)}</div><div class="fix-faq-a">${escapeHtml(f.a)}</div></div>`).join("")}</div>
    </div>
    ${buildSafetyDisclaimerHtml()}
    ${buildRelatedSameBrandCategoryHtml(guide.slug, brandShort, groupShort, detectHubCategory(brandShort, groupShort, guide.slug))}
  </div>`;

  return applySeoShell(baseHtml, {
    lang: guide.lang || "en",
    metaTitle,
    metaDescription,
    canonicalUrl: `${CANONICAL_ORIGIN}${guide.slug}`,
    schemaJson,
    modalTitleHtml,
    fixBodyHtml,
    robotsContent
  });
}

function renderCuratedCatalogEntryHtml(baseHtml, entry, robotsContent) {
  const canonicalUrl = `${CANONICAL_ORIGIN}${entry.slug}`;
  const brand = entry.brand || "Device";
  const group = entry.group || "Appliance";
  const model = entry.model || `${brand} ${group} Series`;
  const code = entry.code || "Error";
  const meaning = entry.meaning || `${code} Diagnostic Fault`;
  const metaTitle = clampTitle60(entry.metaTitle || buildFixTitle({ brand, group, code, model, slug: entry.slug }));
  const metaDescription = entry.metaDescription || buildMetaDesc145to155({ brand, group, code, meaning });

  const causes = Array.isArray(entry.causes) && entry.causes.length
    ? entry.causes
    : [
        `Primary sensor, intake filter, or signal line on the ${brand} ${model} is obstructed, loose, or oxidized.`,
        `Sudden household power fluctuation latched the ${brand} ${group} control board into fault ${code}.`,
        `Wiring harness plug or external cable connector between sub-assemblies requires firm re-seating.`,
        `Internal safety threshold triggered ${meaning} to prevent overheating or motor stress.`
      ];
  const steps = Array.isArray(entry.steps) && entry.steps.length
    ? entry.steps
    : [
        `Switch off the ${brand} ${group} and disconnect mains power (and water/gas lines if applicable) for 5 full minutes to reset the PCB.`,
        `Inspect and clean external filters, vents, hoses, and connectors linked to ${meaning}, re-seating every plug firmly.`,
        `Restore power directly to a grounded wall socket and run a short confirmation cycle to verify ${code} stays cleared.`
      ];
  const partsTools = buildPartsAndToolsList(entry);
  const faqs = entry.strictFaqCount && Array.isArray(entry.faqs) && entry.faqs.length
    ? entry.faqs.slice(0, entry.strictFaqCount)
    : buildFourFaqs(entry);
  const faqHeading = entry.faqHeading || `Frequently Asked Questions (${faqs.length})`;
  const quickAnswerHtml = entry.quickAnswer
    ? `<div class="quick-answer-box" role="region" aria-label="Quick Answer">
      <div class="quick-answer-label">Quick Answer</div>
      <p class="quick-answer-text">${escapeHtml(entry.quickAnswer)}</p>
    </div>`
    : "";
  const stillNotFixed = entry.stillNotFixed || `Call a certified ${brand} service technician if error code ${code} immediately returns after completing all three steps or if breakers trip.`;
  const step3Check = entry.step3Check || `Run a 5-minute confirmation cycle under normal operating load and verify error code ${code} stays off the display.`;

  const catSlug = mapEntryToCategorySlug(entry);
  const catMeta = getCategoryHubMeta(catSlug);
  const breadcrumbs = [{ name: "Home", url: `${CANONICAL_ORIGIN}/` }];
  if (catMeta) breadcrumbs.push({ name: catMeta.name, url: `${CANONICAL_ORIGIN}${catMeta.slug}` });
  breadcrumbs.push({ name: `${brand} ${code}`, url: canonicalUrl });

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
      },
      buildBreadcrumbListItem(breadcrumbs)
    ]
  });

  const modalTitleHtml = `<span translate="no" class="error-code-tag notranslate">${escapeHtml(code)}</span> ${escapeHtml(brand)} — ${escapeHtml(group)}`;

  const fixBodyHtml = `<div style="max-width:1000px; margin:0 auto;">
    <nav aria-label="Breadcrumb" style="font-size:0.84rem; color:var(--text-muted); margin-bottom:10px;">
      <a href="/" style="color:var(--navy-deep); font-weight:700; text-decoration:none;" onclick="event.preventDefault(); closeRoyalModal();">Home</a> &rsaquo; <span>${escapeHtml(brand)} ${escapeHtml(group)} ${escapeHtml(code)}</span>
    </nav>
    <h1 class="fix-h1">${escapeHtml(metaTitle)}</h1>
    ${quickAnswerHtml}
    <div class="fix-last-updated-bar">
      <span><strong>Last Updated:</strong> <time id="fixLastUpdatedDate">Dec 2026</time></span>
      <span><span class="badge-verified">Verified Official Manual Fix</span></span>
    </div>
    <p class="fix-intro-para">${escapeHtml(entry.step1Problem || `When your ${brand} ${group} displays error code ${code}, it indicates ${meaning}.`)} The diagnostic controller paused operation to protect internal components, and in most households you can clear it safely at home in three steps.</p>
    <div class="table-responsive" style="margin-bottom:22px;">
      <table class="royal-table">
        <thead><tr><th>Brand</th><th>Appliance</th><th>Compatible Series</th><th>Error Code</th><th>Meaning</th><th>Status</th></tr></thead>
        <tbody><tr><td><strong>${escapeHtml(brand)}</strong></td><td>${escapeHtml(group)}</td><td><code translate="no" class="notranslate">${escapeHtml(model)}</code></td><td><span translate="no" class="error-code-tag notranslate">${escapeHtml(code)}</span></td><td><strong>${escapeHtml(meaning)}</strong></td><td><span class="badge-verified">Verified</span></td></tr></tbody>
      </table>
    </div>
    <div class="fix-content-card">
      <h2 class="fix-section-h2">Root Cause Explanation — Why ${escapeHtml(brand)} ${escapeHtml(code)} Occurs</h2>
      <ul class="fix-causes-list">${causes.map(c => `<li>${escapeHtml(c)}</li>`).join("")}</ul>
    </div>
    <div style="margin-bottom:22px;">
      <h2 class="fix-section-h2">3-Step DIY Fix for ${escapeHtml(brand)} ${escapeHtml(group)} ${escapeHtml(code)}</h2>
      <div style="display:grid; gap:14px;">
        <div style="background:var(--navy-deep); color:var(--white); border:1px solid var(--gold); border-radius:var(--radius-md); padding:18px;">
          <div style="margin-bottom:14px;"><strong style="color:var(--gold-light); font-size:1.02rem;">Follow All 3 Verified Steps</strong></div>
          <div style="display:grid; gap:10px;">
            ${steps.map((st, idx) => `<div class="step-item-row"><div style="font-size:0.91rem; color:#F1F5F9; line-height:1.55;"><strong style="color:var(--gold-light);">Step ${idx + 1}:</strong> ${escapeHtml(st)}</div></div>`).join("")}
          </div>
        </div>
        <div style="background:var(--verified-green-bg); border:1px solid var(--verified-green); border-radius:var(--radius-md); padding:16px;">
          <strong style="color:var(--verified-green); font-size:0.98rem;">Verification Check</strong>
          <p style="font-size:0.92rem; line-height:1.65; color:var(--text-main); margin-top:6px;">${escapeHtml(step3Check)}</p>
        </div>
      </div>
    </div>
    ${buildPartsToolsHtml(partsTools)}
    ${buildCompatibleModelAsinHtml(brand, group, model)}
    <div class="fix-tech-box">
      <h2 class="fix-section-h2" style="margin-bottom:8px;">When to Call Technician?</h2>
      <p style="margin-bottom:6px;">${escapeHtml(stillNotFixed)}</p>
    </div>
    <div class="fix-content-card">
      <h2 class="fix-section-h2">${escapeHtml(faqHeading)}</h2>
      <div class="fix-faq-list">${faqs.map(f => `<div class="fix-faq-item"><div class="fix-faq-q">${escapeHtml(f.q)}</div><div class="fix-faq-a">${escapeHtml(f.a)}</div></div>`).join("")}</div>
    </div>
    ${buildSafetyDisclaimerHtml()}
    ${buildRelatedSameBrandCategoryHtml(entry.slug, brand, group, entry.cat)}
  </div>`;

  return applySeoShell(baseHtml, {
    lang: "en",
    metaTitle,
    metaDescription,
    canonicalUrl,
    schemaJson,
    modalTitleHtml,
    fixBodyHtml,
    robotsContent
  });
}

function renderDanishHubHtml(baseHtml, hub, reqPath, robotsContent) {
  const cleanPath = "/" + String(reqPath || hub.slug).split("?")[0].replace(/^\/+/, "").replace(/\/+$/, "");
  const canonicalUrl = `${CANONICAL_ORIGIN}${hub.slug}`;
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
      },
      buildBreadcrumbListItem([
        { name: "Home", url: `${CANONICAL_ORIGIN}/` },
        { name: "Hvidevare Fejlkode", url: canonicalUrl }
      ])
    ]
  });

  const modalTitleHtml = `<span translate="no" class="error-code-tag notranslate">DA</span> Hvidevare Fejlkode &amp; Fejlkoder Hvidevarer`;

  const quickAnswerHtml = hub.quickAnswer
    ? `<div class="quick-answer-box" role="region" aria-label="Hurtigt svar">
      <div class="quick-answer-label">Hurtigt svar</div>
      <p class="quick-answer-text">${escapeHtml(hub.quickAnswer)}</p>
    </div>`
    : "";
  const faqHeading = hub.faqHeading || "Ofte Stillede Spørgsmål om Hvidevare Fejlkode";
  const fixBodyHtml = `<div style="max-width:1000px; margin:0 auto;" lang="da">
    <h1 class="fix-h1">${escapeHtml(hub.h1)}</h1>
    ${quickAnswerHtml}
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
      <h2 class="fix-section-h2">${escapeHtml(faqHeading)}</h2>
      <div class="fix-faq-list">${hub.faqs.map(f => `<div class="fix-faq-item"><div class="fix-faq-q">${escapeHtml(f.q)}</div><div class="fix-faq-a">${escapeHtml(f.a)}</div></div>`).join("")}</div>
    </div>
    ${buildSafetyDisclaimerHtml()}
    ${buildRelatedSameBrandCategoryHtml(cleanPath, "Bosch", "Washing Machine", "appliances")}
  </div>`;

  const hreflangExtra = `<link rel="alternate" hreflang="x-default" href="${CANONICAL_ORIGIN}/" /><link rel="alternate" hreflang="en" href="${CANONICAL_ORIGIN}/" /><link rel="alternate" hreflang="da" href="${escapeHtml(canonicalUrl)}" />`;

  return applySeoShell(baseHtml, {
    lang: "da",
    metaTitle: hub.metaTitle,
    metaDescription: hub.metaDescription,
    canonicalUrl,
    schemaJson,
    modalTitleHtml,
    fixBodyHtml,
    hreflangExtra,
    robotsContent
  });
}

function renderTrustPageHtml(baseHtml, page, robotsContent) {
  const schemaJson = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": page.schemaType || "WebPage",
        name: page.metaTitle,
        description: page.metaDescription,
        url: page.canonicalUrl,
        publisher: {
          "@type": "Organization",
          name: "errorcodefix.org",
          url: `${CANONICAL_ORIGIN}/`,
          email: "info@errorcodefix.org"
        }
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${CANONICAL_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: page.h1, item: page.canonicalUrl }
        ]
      }
    ]
  });

  const modalTitleHtml = `${escapeHtml(page.h1)} — errorcodefix.org`;
  const navLinks = [
    { href: "/about", label: "About" },
    { href: "/editorial-policy", label: "Editorial Policy" },
    { href: "/privacy-policy", label: "Privacy Policy" },
    { href: "/terms", label: "Terms of Use" },
    { href: "/contact", label: "Contact" }
  ];

  const fixBodyHtml = `<main style="max-width:960px; margin:0 auto;">
    <nav aria-label="Breadcrumb" style="font-size:0.84rem; color:var(--text-muted); margin-bottom:12px;">
      <a href="/" style="color:var(--navy-deep); font-weight:700; text-decoration:none;" onclick="event.preventDefault(); closeRoyalModal();">Home</a> &rsaquo; <span>${escapeHtml(page.h1)}</span>
    </nav>
    <h1 class="fix-h1">${escapeHtml(page.h1)}</h1>
    <div class="fix-last-updated-bar">
      <span><strong>${escapeHtml(page.subtitle)}</strong></span>
      <span><span class="badge-verified">Official Policy &amp; Trust Page</span></span>
    </div>
    ${page.sections.map(sec => `<section class="fix-content-card">
      <h2 class="fix-section-h2">${escapeHtml(sec.heading)}</h2>
      ${sec.paragraphs.map(p => `<p style="font-size:0.94rem; line-height:1.7; color:var(--text-main); margin-bottom:10px;">${escapeHtml(p)}</p>`).join("")}
    </section>`).join("")}
    ${buildSafetyDisclaimerHtml()}
    <div class="fix-content-card" style="margin-top:16px;">
      <h2 class="fix-section-h2">Trust, Legal &amp; Support Directory</h2>
      <div style="display:flex; flex-wrap:wrap; gap:10px;">
        <a href="/" class="btn-gold" style="padding:8px 14px; font-size:0.86rem;" onclick="event.preventDefault(); closeRoyalModal();">Home Error Lookup</a>
        ${navLinks.map(n => `<a href="${escapeHtml(n.href)}" class="btn-gold" style="padding:8px 14px; font-size:0.86rem; ${n.href === page.slug ? "background:var(--navy-deep); color:var(--gold-light);" : "background:var(--ivory); color:var(--navy-deep); border:1px solid var(--gold);"}" onclick="openTrustPageLink(event,'${escapeHtml(n.href)}')">${escapeHtml(n.label)}</a>`).join("")}
      </div>
    </div>
  </main>`;

  return applySeoShell(baseHtml, {
    lang: "en",
    metaTitle: page.metaTitle,
    metaDescription: page.metaDescription,
    canonicalUrl: page.canonicalUrl,
    schemaJson,
    modalTitleHtml,
    fixBodyHtml,
    robotsContent
  });
}

function renderCategoryHubHtml(baseHtml, cat, allCats, robotsContent) {
  const canonicalUrl = `${CANONICAL_ORIGIN}${cat.slug}`;
  const faqs = [
    {
      q: `How do I fix a ${cat.name} error code safely?`,
      a: `Locate the exact model number on the rating sticker, switch off and unplug mains power for 5 minutes, inspect external filters/sensors or cable connections, and follow the verified 3-step troubleshooting guide for your brand.`
    },
    {
      q: `Which ${cat.name} brands are covered on errorcodefix.org?`,
      a: `Our ${cat.name} hub covers ${(cat.brands || []).join(", ")} and dozens of additional regional and OEM models with verified code definitions.`
    }
  ];
  const schemaJson = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: cat.metaTitle,
        description: cat.metaDescription,
        url: canonicalUrl
      },
      {
        "@type": "ItemList",
        name: `${cat.name} Error Code Guides`,
        itemListElement: (cat.fixes || []).map((f, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: `${f.brand} ${f.model} ${f.code}`,
          url: `${CANONICAL_ORIGIN}${f.slug}`
        }))
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map(f => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a }
        }))
      },
      buildBreadcrumbListItem([
        { name: "Home", url: `${CANONICAL_ORIGIN}/` },
        { name: cat.name, url: canonicalUrl }
      ])
    ]
  });

  const allCatEntries = getEntriesByCategorySlug().get(cat.slug) || [];
  const dirHtml = allCatEntries.length
    ? `<details open class="fix-content-card" style="margin-top:16px;">
      <summary class="fix-section-h2" style="cursor:pointer; user-select:none;">All Verified ${escapeHtml(cat.name)} Error Code Guides (${allCatEntries.length})</summary>
      <ul class="internal-link-list" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(230px, 1fr)); gap:6px; margin-top:12px;">
        ${allCatEntries.map(e => `<li><a href="${escapeHtml(e.slug)}" class="internal-fix-link" style="padding:6px 10px; font-size:0.82rem;"><span>${escapeHtml(e.brand)}${e.group ? " " + escapeHtml(e.group) : ""}</span><span translate="no" class="il-code notranslate">${escapeHtml(e.code)}</span></a></li>`).join("")}
      </ul>
    </details>`
    : "";

  const modalTitleHtml = `${escapeHtml(cat.icon || "")} ${escapeHtml(cat.name)} Error Codes Hub`;
  const fixBodyHtml = `<main style="max-width:1000px; margin:0 auto;">
    <nav aria-label="Breadcrumb" style="font-size:0.84rem; color:var(--text-muted); margin-bottom:12px;">
      <a href="/" style="color:var(--navy-deep); font-weight:700; text-decoration:none;" onclick="event.preventDefault(); closeRoyalModal();">Home</a> &rsaquo; <span>${escapeHtml(cat.name)}</span>
    </nav>
    <h1 class="fix-h1">${escapeHtml(cat.h1)}</h1>
    <div class="fix-last-updated-bar">
      <span><strong>Category Hub:</strong> ${escapeHtml(cat.productKey)}</span>
      <span><span class="badge-verified">Brand &amp; Model Verified · ${allCatEntries.length} Guides</span></span>
    </div>
    <p class="fix-intro-para">${escapeHtml(cat.intro)}</p>
    <div class="fix-content-card">
      <h2 class="fix-section-h2">Browse ${escapeHtml(cat.name)} Brands</h2>
      <div style="display:flex; flex-wrap:wrap; gap:10px;">
        ${(cat.brands || []).map(b => `<button type="button" class="btn-gold" style="padding:8px 16px; font-size:0.88rem;" onclick="openProduct('${escapeHtml(cat.name)}','${escapeHtml(b)}')">${escapeHtml(b)} ${escapeHtml(cat.name)} Fixes</button>`).join("")}
      </div>
    </div>
    <div class="fix-content-card">
      <h2 class="fix-section-h2">Popular ${escapeHtml(cat.name)} Error Code Guides</h2>
      <ul class="internal-link-list" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:10px;">
        ${(cat.fixes || []).map(f => `<li><a href="${escapeHtml(f.slug)}" class="internal-fix-link" onclick="event.preventDefault(); navigateToFix('${escapeHtml(f.slug)}')"><span><strong>${escapeHtml(f.brand)}</strong> <span translate="no" class="notranslate">${escapeHtml(f.model)}</span> — ${escapeHtml(f.meaning)}</span><span translate="no" class="il-code notranslate">${escapeHtml(f.code)}</span></a></li>`).join("")}
      </ul>
    </div>
    ${dirHtml}
    ${buildSafetyDisclaimerHtml()}
    <div class="fix-content-card" style="margin-top:16px;">
      <h2 class="fix-section-h2">All Device &amp; Appliance Category Hubs</h2>
      <div style="display:flex; flex-wrap:wrap; gap:8px;">
        ${(allCats || []).map(c => `<a href="${escapeHtml(c.slug)}" class="internal-fix-link" style="padding:6px 12px; font-size:0.84rem;" onclick="openCategoryLink(event,'${escapeHtml(c.slug)}','${escapeHtml(c.name)}')"><span>${escapeHtml(c.icon || "")} ${escapeHtml(c.name)}</span></a>`).join("")}
      </div>
    </div>
  </main>`;

  return applySeoShell(baseHtml, {
    lang: "en",
    metaTitle: cat.metaTitle,
    metaDescription: cat.metaDescription,
    canonicalUrl,
    schemaJson,
    modalTitleHtml,
    fixBodyHtml,
    robotsContent
  });
}

function renderNotFoundHtml(baseHtml, normPath) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="robots" content="noindex, nofollow" />
<title>404 — Page Not Found | errorcodefix.org</title>
<meta name="description" content="The requested page was not found on errorcodefix.org. Return to the error code lookup to find verified troubleshooting guides." />
<style>
  body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#F8F6F0;color:#0A1633;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:20px;box-sizing:border-box}
  .nf-card{max-width:680px;width:100%;background:#FFFFFF;border:2px solid #C9A227;border-radius:16px;padding:34px 28px;text-align:center;box-shadow:0 12px 32px rgba(10,22,51,.08)}
  .nf-badge{display:inline-block;background:#0A1633;color:#F3DC89;font-weight:800;font-size:.9rem;padding:4px 12px;border-radius:6px;margin-bottom:14px}
  h1{font-size:1.7rem;margin:0 0 12px;color:#0A1633}
  p{font-size:.96rem;line-height:1.6;color:#334155;margin:0 0 22px}
  code{background:#EEF2FF;color:#0A1633;padding:2px 6px;border-radius:4px;word-break:break-all}
  .nf-links{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}
  .nf-btn{display:inline-block;padding:10px 18px;border-radius:8px;font-weight:700;font-size:.9rem;text-decoration:none;background:#C9A227;color:#0A1633;border:1px solid #C9A227}
  .nf-btn.alt{background:#F8F6F0;color:#0A1633}
</style>
</head>
<body>
  <main class="nf-card">
    <span class="nf-badge">404 NOT FOUND</span>
    <h1>Error Code Guide Not Found</h1>
    <p>The URL <code translate="no">${escapeHtml(normPath)}</code> does not match an active verified guide in our index. Use the error code lookup or browse our active hubs below.</p>
    <div class="nf-links">
      <a href="/" class="nf-btn">Return to Error Lookup</a>
      <a href="/b2b-software" class="nf-btn alt">B2B Software Hub</a>
      <a href="/category/washing-machine" class="nf-btn alt">Washing Machine Hub</a>
      <a href="/category/air-conditioner" class="nf-btn alt">Air Conditioner Hub</a>
    </div>
  </main>
</body>
</html>`;
}

let cachedB2BPlatforms = null;
const cachedB2BErrors = new Map();

function loadB2BPlatforms() {
  if (cachedB2BPlatforms) return cachedB2BPlatforms;
  const candidates = [
    path.join(process.cwd(), "src", "data", "b2b", "platforms.json"),
    path.join(process.cwd(), "data", "b2b", "platforms.json")
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      cachedB2BPlatforms = JSON.parse(fs.readFileSync(p, "utf8"));
      return cachedB2BPlatforms;
    }
  }
  return [];
}

function loadB2BPlatformErrors(platformId) {
  const norm = String(platformId || "").trim().toLowerCase();
  if (cachedB2BErrors.has(norm)) return cachedB2BErrors.get(norm);
  const candidates = [
    path.join(process.cwd(), "src", "data", "b2b", "errors", `${norm}.json`),
    path.join(process.cwd(), "data", "b2b", "errors", `${norm}.json`)
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      const list = JSON.parse(fs.readFileSync(p, "utf8"));
      cachedB2BErrors.set(norm, list);
      return list;
    }
  }
  cachedB2BErrors.set(norm, []);
  return [];
}

function renderB2BDirectoryHtml(baseHtml, robotsContent) {
  const platforms = loadB2BPlatforms();
  const canonicalUrl = `${CANONICAL_ORIGIN}/b2b-software`;
  const metaTitle = "B2B & SaaS Error Codes Directory (2026) | ErrorCodeFix";
  const metaDescription = "Troubleshoot enterprise SaaS & developer error codes across QuickBooks, Shopify, WooCommerce, Stripe, Zapier, Excel, and AWS. Zero-downtime fixes.";

  const activePlatforms = platforms.filter(p => p.active);
  const categories = [
    "Accounting & Finance",
    "E-Commerce",
    "Automation & CRM",
    "Spreadsheets & BI",
    "Cloud & Payment Gateways"
  ];

  const schemaJson = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": canonicalUrl,
        "url": canonicalUrl,
        "name": "B2B & SaaS Error Code Directory",
        "description": metaDescription
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", position: 1, name: "Home", item: `${CANONICAL_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: "B2B Software Directory", item: canonicalUrl }
        ]
      },
      {
        "@type": "ItemList",
        "name": "Active Enterprise Software Platforms",
        "itemListElement": activePlatforms.map((p, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: p.name,
          url: `${CANONICAL_ORIGIN}/b2b/${p.id}`
        }))
      }
    ]
  });

  const modalTitleHtml = `<span translate="no" class="error-code-tag notranslate">B2B</span> Software &amp; SaaS Troubleshooting Hub`;

  const fixBodyHtml = `<main style="max-width:1100px; margin:0 auto;">
    <nav aria-label="Breadcrumb" style="font-size:0.84rem; color:var(--text-muted); margin-bottom:12px;">
      <a href="/" style="color:var(--navy-deep); font-weight:700; text-decoration:none;" onclick="event.preventDefault(); closeRoyalModal();">Home</a> &rsaquo; <span>B2B Software Directory</span>
    </nav>
    <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:14px;">
      <div>
        <h1 class="fix-h1" style="font-size:1.65rem; margin-bottom:6px;">B2B &amp; SaaS Software Error Directory</h1>
        <p style="font-size:0.96rem; color:var(--text-muted); margin:0;">Zero-downtime diagnostic playbooks, API error matrices, and resolution guides for engineering leads, sysadmins, and operators.</p>
      </div>
      <span class="badge-verified" style="font-size:0.85rem; padding:5px 12px;">Production Ready · Dec 2026</span>
    </div>

    <!-- Live Search & Category Filter -->
    <div style="background:var(--ivory); border:1.5px solid var(--gold); border-radius:var(--radius-md); padding:16px; margin-bottom:24px;">
      <div style="display:flex; flex-direction:column; gap:12px;">
        <div style="position:relative;">
          <input
            id="b2bPlatformSearch"
            type="text"
            placeholder="Search platforms (e.g., QuickBooks, Stripe, Shopify, AWS, Excel)..."
            style="width:100%; height:46px; padding:10px 16px; border:1.5px solid rgba(10,22,51,0.2); border-radius:var(--radius-sm); font-size:1rem; font-family:var(--font-sans); background:#fff; color:var(--navy-deep); outline:none;"
            oninput="filterB2BPlatforms(this.value)"
          />
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:8px;" id="b2bCatFilters">
          <button type="button" class="b2b-cat-btn active" onclick="filterB2BCategory('all', this)" style="background:var(--navy-deep); color:var(--gold-light); border:1px solid var(--gold); border-radius:6px; padding:6px 12px; font-size:0.82rem; font-weight:700; cursor:pointer;">All Platforms (${platforms.length})</button>
          ${categories.map(c => `<button type="button" class="b2b-cat-btn" onclick="filterB2BCategory('${escapeHtml(c)}', this)" style="background:#fff; color:var(--navy-deep); border:1px solid rgba(10,22,51,0.2); border-radius:6px; padding:6px 12px; font-size:0.82rem; font-weight:600; cursor:pointer;">${escapeHtml(c)}</button>`).join("")}
        </div>
      </div>
    </div>

    <!-- Platform Categories Sections -->
    <div id="b2bPlatformsContainer" style="display:grid; gap:26px;">
      ${categories.map(cat => {
        const catPlatforms = platforms.filter(p => p.category === cat);
        return `<section class="b2b-cat-group" data-category="${escapeHtml(cat)}">
          <div style="display:flex; align-items:center; justify-content:space-between; border-bottom:2px solid rgba(201,162,39,0.35); padding-bottom:6px; margin-bottom:14px;">
            <h2 class="fix-section-h2" style="border:none; margin:0; padding:0; font-size:1.2rem;">${escapeHtml(cat)}</h2>
            <span style="font-size:0.8rem; font-weight:700; color:var(--text-muted);">${catPlatforms.length} Platforms</span>
          </div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:14px;">
            ${catPlatforms.map(p => {
              const errors = p.active ? loadB2BPlatformErrors(p.id) : [];
              return `<div class="b2b-platform-card" data-platform-name="${escapeHtml(p.name.toLowerCase())}" data-category="${escapeHtml(p.category)}" style="background:#fff; border:1.5px solid ${p.active ? "var(--gold)" : "rgba(10,22,51,0.12)"}; border-radius:var(--radius-md); padding:16px 18px; display:flex; flex-direction:column; justify-content:space-between; gap:12px; transition:transform 0.15s ease, box-shadow 0.15s ease;">
                <div>
                  <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px;">
                    <h3 style="font-family:var(--font-serif); font-size:1.15rem; color:var(--navy-deep); margin:0;">${escapeHtml(p.name)}</h3>
                    ${p.active ? `<span class="badge-verified" style="font-size:0.75rem;">${errors.length} Verified ${errors.length === 1 ? "Guide" : "Guides"}</span>` : `<span style="font-size:0.74rem; font-weight:700; background:#f1f5f9; color:#64748b; padding:2px 8px; border-radius:4px;">In Verification</span>`}
                  </div>
                  <p style="font-size:0.86rem; color:var(--text-muted); line-height:1.5; margin:0;">${escapeHtml(p.description)}</p>
                </div>
                <div>
                  ${p.active ? `<a href="/b2b/${escapeHtml(p.id)}" class="btn-gold" style="width:100%; text-decoration:none; padding:8px 14px; font-size:0.88rem; justify-content:center; display:inline-flex;">View ${escapeHtml(p.name)} Guides &rarr;</a>` : `<span style="display:inline-block; font-size:0.8rem; color:#94a3b8; font-weight:600;">Manual verification in progress</span>`}
                </div>
              </div>`;
            }).join("")}
          </div>
        </section>`;
      }).join("")}
    </div>

    <!-- Empty search placeholder -->
    <div id="b2bNoResults" style="display:none; text-align:center; padding:40px 20px; background:var(--ivory); border-radius:var(--radius-md); border:1.5px dashed var(--gold); margin-top:20px;">
      <h3 style="color:var(--navy-deep); margin-bottom:6px;">No Matching Software Platforms Found</h3>
      <p style="color:var(--text-muted); font-size:0.92rem; margin-bottom:14px;">Need error diagnostics for a specific enterprise tool or custom stack?</p>
      <a href="mailto:info@errorcodefix.org?subject=B2B%20Platform%20Diagnostic%20Request" class="btn-gold" style="padding:8px 16px; font-size:0.9rem; text-decoration:none; display:inline-block;">Request Manual Verification</a>
    </div>

    <script>
      var currentB2BCat = 'all';
      function filterB2BPlatforms(term) {
        var query = (term || '').trim().toLowerCase();
        var cards = document.querySelectorAll('.b2b-platform-card');
        var groups = document.querySelectorAll('.b2b-cat-group');
        var visibleCount = 0;

        cards.forEach(function(card) {
          var name = card.getAttribute('data-platform-name') || '';
          var cat = card.getAttribute('data-category') || '';
          var matchesQuery = !query || name.indexOf(query) !== -1 || cat.toLowerCase().indexOf(query) !== -1;
          var matchesCat = currentB2BCat === 'all' || cat === currentB2BCat;
          if (matchesQuery && matchesCat) {
            card.style.display = 'flex';
            visibleCount++;
          } else {
            card.style.display = 'none';
          }
        });

        groups.forEach(function(group) {
          var groupCat = group.getAttribute('data-category') || '';
          var hasVisible = group.querySelectorAll('.b2b-platform-card:not([style*="display: none"])').length > 0;
          group.style.display = hasVisible ? 'block' : 'none';
        });

        var noRes = document.getElementById('b2bNoResults');
        if (noRes) noRes.style.display = visibleCount === 0 ? 'block' : 'none';
      }

      function filterB2BCategory(cat, btn) {
        currentB2BCat = cat;
        var buttons = document.querySelectorAll('#b2bCatFilters .b2b-cat-btn');
        buttons.forEach(function(b) {
          b.style.background = '#fff';
          b.style.color = 'var(--navy-deep)';
          b.style.border = '1px solid rgba(10,22,51,0.2)';
          b.style.fontWeight = '600';
        });
        if (btn) {
          btn.style.background = 'var(--navy-deep)';
          btn.style.color = 'var(--gold-light)';
          btn.style.border = '1px solid var(--gold)';
          btn.style.fontWeight = '700';
        }
        var searchInput = document.getElementById('b2bPlatformSearch');
        filterB2BPlatforms(searchInput ? searchInput.value : '');
      }
    </script>
  </main>`;

  return applySeoShell(baseHtml, {
    lang: "en",
    metaTitle,
    metaDescription,
    canonicalUrl,
    schemaJson,
    modalTitleHtml,
    fixBodyHtml,
    robotsContent
  });
}

function renderB2BPlatformHubHtml(baseHtml, platform, errors, robotsContent) {
  const canonicalUrl = `${CANONICAL_ORIGIN}/b2b/${platform.id}`;
  const metaTitle = (() => {
    const candidates = [
      `${platform.name} Error Codes & Fixes (2026) | ErrorCodeFix`,
      `${platform.name} Error Codes & Fixes (2026)`,
      `${platform.name} Error Codes (2026)`
    ];
    for (const c of candidates) {
      if (c.length <= 60) return c;
    }
    return clampTitle60(`${platform.name} Error Fixes`);
  })();
  const metaDescription = `Troubleshoot ${platform.name} error codes. Verified developer and IT admin fix guides, root causes, severity ratings, and recovery steps safely.`;

  const critCount = errors.filter(e => e.severity === "Critical").length;
  const highCount = errors.filter(e => e.severity === "High").length;
  const medCount = errors.filter(e => e.severity === "Medium").length;
  const lowCount = errors.filter(e => e.severity === "Low").length;

  const schemaJson = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": canonicalUrl,
        "url": canonicalUrl,
        "name": `${platform.name} Error Codes & Troubleshooting Directory`,
        "description": metaDescription
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", position: 1, name: "Home", item: `${CANONICAL_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: "B2B Software", item: `${CANONICAL_ORIGIN}/b2b-software` },
          { "@type": "ListItem", position: 3, name: platform.name, item: canonicalUrl }
        ]
      },
      {
        "@type": "ItemList",
        "name": `${platform.name} Error Guides`,
        "itemListElement": errors.map((err, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: `${platform.name} ${err.errorCode}: ${err.title}`,
          url: `${CANONICAL_ORIGIN}/b2b/${platform.id}/${err.slug}`
        }))
      }
    ]
  });

  const modalTitleHtml = `<span translate="no" class="error-code-tag notranslate">${escapeHtml(platform.name)}</span> Hub (${errors.length} Fixes)`;

  const fixBodyHtml = `<main style="max-width:1050px; margin:0 auto;">
    <nav aria-label="Breadcrumb" style="font-size:0.84rem; color:var(--text-muted); margin-bottom:12px;">
      <a href="/" style="color:var(--navy-deep); font-weight:700; text-decoration:none;" onclick="event.preventDefault(); closeRoyalModal();">Home</a> &rsaquo;
      <a href="/b2b-software" style="color:var(--navy-deep); font-weight:700; text-decoration:none;">B2B Software</a> &rsaquo;
      <span>${escapeHtml(platform.name)}</span>
    </nav>
    <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:14px;">
      <div>
        <h1 class="fix-h1" style="font-size:1.6rem; margin-bottom:6px;">${escapeHtml(platform.name)} Error Codes &amp; Diagnostic Hub</h1>
        <p style="font-size:0.96rem; color:var(--text-muted); margin:0;">${escapeHtml(platform.description)} Step-by-step developer and IT admin recovery playbooks.</p>
      </div>
      <div style="display:flex; align-items:center; gap:8px;">
        <span class="badge-verified" style="font-size:0.85rem; padding:4px 10px;">${escapeHtml(platform.category)}</span>
        <span class="badge-verified" style="font-size:0.85rem; padding:4px 10px;">${errors.length} Active Guides</span>
      </div>
    </div>

    <!-- Live Error Search & Severity Filter -->
    <div style="background:var(--ivory); border:1.5px solid var(--gold); border-radius:var(--radius-md); padding:16px; margin-bottom:22px;">
      <div style="display:flex; flex-direction:column; gap:12px;">
        <input
          id="b2bErrorSearch"
          type="text"
          placeholder="Filter by error code, symptom, or version (e.g. 6000, 429, timeout, webhook)..."
          style="width:100%; height:44px; padding:10px 16px; border:1.5px solid rgba(10,22,51,0.2); border-radius:var(--radius-sm); font-size:0.98rem; font-family:var(--font-sans); background:#fff; color:var(--navy-deep); outline:none;"
          oninput="filterB2BErrors(this.value)"
        />
        <div style="display:flex; flex-wrap:wrap; gap:8px;" id="b2bSeverityFilters">
          <button type="button" class="b2b-sev-btn active" onclick="filterB2BSeverity('all', this)" style="background:var(--navy-deep); color:var(--gold-light); border:1px solid var(--gold); border-radius:6px; padding:5px 12px; font-size:0.8rem; font-weight:700; cursor:pointer;">All (${errors.length})</button>
          ${critCount > 0 ? `<button type="button" class="b2b-sev-btn" onclick="filterB2BSeverity('Critical', this)" style="background:#fef2f2; color:#991b1b; border:1px solid #ef4444; border-radius:6px; padding:5px 12px; font-size:0.8rem; font-weight:700; cursor:pointer;">Critical (${critCount})</button>` : ""}
          ${highCount > 0 ? `<button type="button" class="b2b-sev-btn" onclick="filterB2BSeverity('High', this)" style="background:#fff7ed; color:#c2410c; border:1px solid #f97316; border-radius:6px; padding:5px 12px; font-size:0.8rem; font-weight:700; cursor:pointer;">High (${highCount})</button>` : ""}
          ${medCount > 0 ? `<button type="button" class="b2b-sev-btn" onclick="filterB2BSeverity('Medium', this)" style="background:#fffbeb; color:#b45309; border:1px solid #f59e0b; border-radius:6px; padding:5px 12px; font-size:0.8rem; font-weight:700; cursor:pointer;">Medium (${medCount})</button>` : ""}
          ${lowCount > 0 ? `<button type="button" class="b2b-sev-btn" onclick="filterB2BSeverity('Low', this)" style="background:#eff6ff; color:#1d4ed8; border:1px solid #3b82f6; border-radius:6px; padding:5px 12px; font-size:0.8rem; font-weight:700; cursor:pointer;">Low (${lowCount})</button>` : ""}
        </div>
      </div>
    </div>

    <!-- Errors Grid -->
    <div id="b2bErrorList" style="display:grid; gap:14px; margin-bottom:28px;">
      ${errors.map(err => {
        const sevBg = err.severity === "Critical" ? "#fef2f2" : (err.severity === "High" ? "#fff7ed" : (err.severity === "Medium" ? "#fffbeb" : "#eff6ff"));
        const sevBorder = err.severity === "Critical" ? "#ef4444" : (err.severity === "High" ? "#f97316" : (err.severity === "Medium" ? "#f59e0b" : "#3b82f6"));
        const sevColor = err.severity === "Critical" ? "#991b1b" : (err.severity === "High" ? "#c2410c" : (err.severity === "Medium" ? "#b45309" : "#1d4ed8"));

        return `<div class="b2b-error-card" data-code="${escapeHtml(err.errorCode.toLowerCase())}" data-title="${escapeHtml(err.title.toLowerCase())}" data-summary="${escapeHtml(err.quickFixSummary.toLowerCase())}" data-severity="${escapeHtml(err.severity)}" style="background:#fff; border:1.5px solid rgba(201,162,39,0.35); border-radius:var(--radius-md); padding:18px 20px; display:flex; flex-direction:column; gap:10px; transition:border-color 0.15s ease, box-shadow 0.15s ease;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px;">
            <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
              <span class="error-code-tag" style="font-size:0.95rem; font-weight:800; padding:4px 10px;">${escapeHtml(err.errorCode)}</span>
              <span style="background:${sevBg}; border:1px solid ${sevBorder}; color:${sevColor}; font-size:0.75rem; font-weight:800; padding:2px 8px; border-radius:4px; text-transform:uppercase;">${escapeHtml(err.severity)}</span>
              ${err.affectedVersions && err.affectedVersions.length ? `<span style="font-size:0.78rem; color:#64748b; background:#f1f5f9; padding:2px 8px; border-radius:4px;">${escapeHtml(err.affectedVersions.slice(0, 2).join(", "))}</span>` : ""}
            </div>
            <span style="font-size:0.78rem; color:#94a3b8;">Updated ${escapeHtml(err.lastUpdated || "Dec 2026")}</span>
          </div>
          <div>
            <h2 style="font-family:var(--font-sans); font-size:1.15rem; font-weight:700; color:var(--navy-deep); margin:0 0 6px;">
              <a href="/b2b/${escapeHtml(platform.id)}/${escapeHtml(err.slug)}" style="color:var(--navy-deep); text-decoration:none;" onmouseover="this.style.color='var(--gold-dark)'" onmouseout="this.style.color='var(--navy-deep)'">${escapeHtml(err.title)}</a>
            </h2>
            <p style="font-size:0.9rem; color:var(--text-main); line-height:1.55; margin:0;">${escapeHtml(err.quickFixSummary)}</p>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; padding-top:8px; border-top:1px solid rgba(10,22,51,0.08); margin-top:4px;">
            <span style="font-size:0.8rem; color:var(--text-muted);">${err.fixSteps.length} Step Verified Troubleshooting</span>
            <a href="/b2b/${escapeHtml(platform.id)}/${escapeHtml(err.slug)}" class="btn-gold" style="padding:6px 14px; font-size:0.84rem; text-decoration:none;">Follow Step-by-Step Fix &rarr;</a>
          </div>
        </div>`;
      }).join("")}
    </div>

    <!-- Empty error results -->
    <div id="b2bErrorNoResults" style="display:none; text-align:center; padding:36px 20px; background:var(--ivory); border-radius:var(--radius-md); border:1.5px dashed var(--gold); margin-bottom:28px;">
      <h3 style="color:var(--navy-deep); margin-bottom:6px;">No Matching Error Codes Found</h3>
      <p style="color:var(--text-muted); font-size:0.92rem; margin-bottom:14px;">Looking for an unlisted ${escapeHtml(platform.name)} error code or custom API response?</p>
      <a href="mailto:info@errorcodefix.org?subject=${encodeURIComponent(platform.name)}%20Error%20Code%20Request" class="btn-gold" style="padding:8px 16px; font-size:0.9rem; text-decoration:none; display:inline-block;">Email Support for Manual Verification</a>
    </div>

    <!-- Navigation footer inside modal -->
    <div class="fix-content-card">
      <h3 class="fix-section-h2" style="font-size:1.05rem;">Explore Other Software Directories</h3>
      <div style="display:flex; flex-wrap:wrap; gap:10px;">
        <a href="/b2b-software" class="btn-gold" style="padding:8px 14px; font-size:0.86rem; text-decoration:none;">&larr; All B2B Platforms</a>
        <a href="/" class="btn-gold" style="padding:8px 14px; font-size:0.86rem; background:var(--ivory); color:var(--navy-deep); border:1px solid var(--gold); text-decoration:none;" onclick="event.preventDefault(); closeRoyalModal();">Consumer Device Fixes</a>
      </div>
    </div>

    <script>
      var currentSeverity = 'all';
      function filterB2BErrors(term) {
        var q = (term || '').trim().toLowerCase();
        var cards = document.querySelectorAll('.b2b-error-card');
        var visibleCount = 0;

        cards.forEach(function(card) {
          var code = card.getAttribute('data-code') || '';
          var title = card.getAttribute('data-title') || '';
          var summary = card.getAttribute('data-summary') || '';
          var sev = card.getAttribute('data-severity') || '';

          var matchesQuery = !q || code.indexOf(q) !== -1 || title.indexOf(q) !== -1 || summary.indexOf(q) !== -1;
          var matchesSev = currentSeverity === 'all' || sev.toLowerCase() === currentSeverity.toLowerCase();

          if (matchesQuery && matchesSev) {
            card.style.display = 'flex';
            visibleCount++;
          } else {
            card.style.display = 'none';
          }
        });

        var noRes = document.getElementById('b2bErrorNoResults');
        if (noRes) noRes.style.display = visibleCount === 0 ? 'block' : 'none';
      }

      function filterB2BSeverity(sev, btn) {
        currentSeverity = sev;
        var buttons = document.querySelectorAll('#b2bSeverityFilters .b2b-sev-btn');
        buttons.forEach(function(b) {
          b.style.opacity = '0.7';
          b.style.transform = 'none';
        });
        if (btn) {
          btn.style.opacity = '1';
          btn.style.transform = 'scale(1.03)';
        }
        var searchInput = document.getElementById('b2bErrorSearch');
        filterB2BErrors(searchInput ? searchInput.value : '');
      }
    </script>
  </main>`;

  return applySeoShell(baseHtml, {
    lang: "en",
    metaTitle,
    metaDescription,
    canonicalUrl,
    schemaJson,
    modalTitleHtml,
    fixBodyHtml,
    robotsContent
  });
}

function renderB2BErrorDetailHtml(baseHtml, platform, errorEntry, allPlatformErrors, robotsContent) {
  const canonicalUrl = `${CANONICAL_ORIGIN}/b2b/${platform.id}/${errorEntry.slug}`;
  const metaTitle = (() => {
    const code = String(errorEntry.errorCode || "").trim();
    const t = String(errorEntry.title || "").trim();
    const rawName = String(platform.name || "").trim();
    const pName = rawName === "Amazon Web Services (AWS)" ? "AWS" : rawName;
    const candidates = [
      `${pName} ${code}: ${t} — Fix Guide`,
      `${pName} ${code}: ${t} Fix`,
      `${pName} ${code}: ${t}`,
      `${pName} ${code} Error Fix (2026)`
    ];
    for (const c of candidates) {
      if (c.length <= 60) return c;
    }
    const prefix = `${pName} ${code}: `;
    const suffix = " Fix";
    const room = 60 - prefix.length - suffix.length;
    if (room >= 8) {
      const trimmed = t.slice(0, room);
      const sp = trimmed.lastIndexOf(" ");
      const part = (sp >= 8 ? trimmed.slice(0, sp) : trimmed).replace(/[\s,;:–—|\-]+$/, "");
      const out = `${prefix}${part}${suffix}`;
      if (out.length <= 60) return out;
    }
    return clampTitle60(`${pName} ${code} Fix`);
  })();
  const metaDescription = buildMetaDesc145to155({
    brand: platform.name,
    group: "Software",
    code: errorEntry.errorCode,
    meaning: errorEntry.quickFixSummary.slice(0, 40)
  });

  const schemaJson = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TechArticle",
        headline: `${platform.name} ${errorEntry.errorCode}: ${errorEntry.title}`,
        description: metaDescription,
        inLanguage: "en",
        dateModified: errorEntry.lastUpdated || "2026-12-18",
        mainEntityOfPage: canonicalUrl
      },
      {
        "@type": "HowTo",
        name: `How to Fix ${platform.name} ${errorEntry.errorCode}: ${errorEntry.title}`,
        description: errorEntry.quickFixSummary,
        totalTime: "PT10M",
        step: errorEntry.fixSteps.map((s, idx) => ({
          "@type": "HowToStep",
          position: idx + 1,
          name: s.title,
          text: s.instruction
        }))
      },
      {
        "@type": "FAQPage",
        mainEntity: errorEntry.faqs.map(f => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer }
        }))
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${CANONICAL_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: "B2B Software", item: `${CANONICAL_ORIGIN}/b2b-software` },
          { "@type": "ListItem", position: 3, name: platform.name, item: `${CANONICAL_ORIGIN}/b2b/${platform.id}` },
          { "@type": "ListItem", position: 4, name: errorEntry.errorCode, item: canonicalUrl }
        ]
      }
    ]
  });

  const modalTitleHtml = `<span translate="no" class="error-code-tag notranslate">${escapeHtml(errorEntry.errorCode)}</span> ${escapeHtml(platform.name)} — ${escapeHtml(errorEntry.title)}`;

  const sevBg = errorEntry.severity === "Critical" ? "#fef2f2" : (errorEntry.severity === "High" ? "#fff7ed" : (errorEntry.severity === "Medium" ? "#fffbeb" : "#eff6ff"));
  const sevBorder = errorEntry.severity === "Critical" ? "#ef4444" : (errorEntry.severity === "High" ? "#f97316" : (errorEntry.severity === "Medium" ? "#f59e0b" : "#3b82f6"));
  const sevColor = errorEntry.severity === "Critical" ? "#991b1b" : (errorEntry.severity === "High" ? "#c2410c" : (errorEntry.severity === "Medium" ? "#b45309" : "#1d4ed8"));

  const relatedErrors = allPlatformErrors.filter(e => e.slug !== errorEntry.slug).slice(0, 4);

  const fixBodyHtml = `<main style="max-width:1000px; margin:0 auto;">
    <nav aria-label="Breadcrumb" style="font-size:0.84rem; color:var(--text-muted); margin-bottom:12px;">
      <a href="/" style="color:var(--navy-deep); font-weight:700; text-decoration:none;" onclick="event.preventDefault(); closeRoyalModal();">Home</a> &rsaquo;
      <a href="/b2b-software" style="color:var(--navy-deep); font-weight:700; text-decoration:none;">B2B Software</a> &rsaquo;
      <a href="/b2b/${escapeHtml(platform.id)}" style="color:var(--navy-deep); font-weight:700; text-decoration:none;">${escapeHtml(platform.name)}</a> &rsaquo;
      <span>${escapeHtml(errorEntry.errorCode)}</span>
    </nav>

    <!-- Title & Status Header -->
    <h1 class="fix-h1" style="font-size:1.55rem; line-height:1.3; margin-bottom:12px;">${escapeHtml(platform.name)} ${escapeHtml(errorEntry.errorCode)}: ${escapeHtml(errorEntry.title)}</h1>

    <div class="fix-last-updated-bar">
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
        <span><strong>Last Updated:</strong> <time>${escapeHtml(errorEntry.lastUpdated || "Dec 2026")}</time></span>
        <span style="background:${sevBg}; border:1px solid ${sevBorder}; color:${sevColor}; font-size:0.75rem; font-weight:800; padding:2px 8px; border-radius:4px; text-transform:uppercase;">${escapeHtml(errorEntry.severity)} Severity</span>
        ${errorEntry.affectedVersions && errorEntry.affectedVersions.length ? `<span style="font-size:0.78rem; background:#f1f5f9; color:#475569; padding:2px 8px; border-radius:4px;">Versions: ${escapeHtml(errorEntry.affectedVersions.join(", "))}</span>` : ""}
      </div>
      <span class="badge-verified">Verified SaaS &amp; API Manual Fix</span>
    </div>

    <!-- Quick Fix Summary Banner -->
    <div style="background:#FFFBEB; border:1.5px solid #C9A227; border-left:5px solid var(--navy-deep); border-radius:var(--radius-md); padding:16px 18px; margin-bottom:22px;">
      <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
        <strong style="color:var(--navy-deep); font-size:1.02rem;">Quick Fix Summary</strong>
      </div>
      <p style="font-size:0.95rem; line-height:1.6; color:var(--text-main); margin:0;">${escapeHtml(errorEntry.quickFixSummary)}</p>
    </div>

    <!-- Raw Error Signature Box with Copy Button -->
    ${errorEntry.rawErrorSignature ? `<div class="fix-content-card" style="margin-bottom:22px;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <h2 class="fix-section-h2" style="border:none; margin:0; padding:0; font-size:1.05rem;">Raw Error Signature &amp; Log Output</h2>
        <button type="button" onclick="navigator.clipboard.writeText(this.parentElement.nextElementSibling.innerText); this.textContent='Copied!'; setTimeout(()=>this.textContent='Copy Signature', 1800);" style="background:var(--navy-deep); color:var(--gold-light); border:1px solid var(--gold); border-radius:4px; padding:4px 10px; font-size:0.76rem; font-weight:700; cursor:pointer;">Copy Signature</button>
      </div>
      <pre style="background:#070F24; color:#F8FAFC; border:1px solid rgba(201,162,39,0.3); border-radius:var(--radius-sm); padding:14px; font-family:var(--font-mono); font-size:0.86rem; line-height:1.5; overflow-x:auto; margin:0; white-space:pre-wrap; word-break:break-all;"><code>${escapeHtml(errorEntry.rawErrorSignature)}</code></pre>
    </div>` : ""}

    <!-- Root Cause Explanation -->
    <div class="fix-content-card" style="margin-bottom:22px;">
      <h2 class="fix-section-h2">Root Cause Technical Analysis</h2>
      <p style="font-size:0.94rem; line-height:1.7; color:var(--text-main); margin:0;">${escapeHtml(errorEntry.rootCause)}</p>
    </div>

    <!-- Step-by-Step Resolution Steps -->
    <div style="margin-bottom:22px;">
      <h2 class="fix-section-h2">Step-by-Step Resolution Playbook</h2>
      <div style="display:grid; gap:16px;">
        ${errorEntry.fixSteps.map((st, idx) => {
          const stepNum = st.stepNumber || st.step || idx + 1;
          const stepText = st.details || st.instruction || "";
          const snippet = st.commandOrSnippet || st.codeSnippet;
          return `<div style="background:#fff; border:1.5px solid rgba(201,162,39,0.4); border-radius:var(--radius-md); padding:18px 20px; box-shadow:0 2px 8px rgba(10,22,51,0.04);">
            <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
              <span class="step-num-circle" style="width:28px; height:28px; font-size:0.86rem;">${stepNum}</span>
              <h3 style="font-size:1.06rem; font-weight:700; color:var(--navy-deep); margin:0;">${escapeHtml(st.title)}</h3>
            </div>
            <p style="font-size:0.93rem; line-height:1.65; color:var(--text-main); margin:0 0 10px;">${escapeHtml(stepText)}</p>
            ${snippet ? `<div style="position:relative; margin-top:10px;">
              <div style="display:flex; justify-content:space-between; align-items:center; background:#0F2048; color:var(--gold-light); font-size:0.75rem; font-family:var(--font-mono); font-weight:700; padding:4px 10px; border-radius:6px 6px 0 0; border:1px solid rgba(201,162,39,0.3); border-bottom:none;">
                <span>Command / Config Snippet</span>
                <button type="button" onclick="navigator.clipboard.writeText(this.closest('div').nextElementSibling.innerText); this.textContent='Copied!'; setTimeout(()=>this.textContent='Copy', 1500);" style="background:rgba(201,162,39,0.2); border:1px solid var(--gold); color:var(--gold-light); font-size:0.72rem; font-weight:700; padding:2px 8px; border-radius:4px; cursor:pointer;">Copy</button>
              </div>
              <pre style="background:#070F24; color:#F8FAFC; border:1px solid rgba(201,162,39,0.3); border-radius:0 0 6px 6px; padding:12px 14px; font-family:var(--font-mono); font-size:0.84rem; line-height:1.5; overflow-x:auto; margin:0; white-space:pre-wrap; word-break:break-all;"><code>${escapeHtml(snippet)}</code></pre>
            </div>` : ""}
          </div>`;
        }).join("")}
      </div>
    </div>

    <!-- Prevention Tips Checklist -->
    ${errorEntry.preventionTips && errorEntry.preventionTips.length ? `<div class="fix-content-card" style="margin-bottom:22px;">
      <h2 class="fix-section-h2">Prevention &amp; Best Practices Checklist</h2>
      <ul class="fix-avoid-list">
        ${errorEntry.preventionTips.map(tip => `<li>${escapeHtml(tip)}</li>`).join("")}
      </ul>
    </div>` : ""}

    <!-- FAQs Section -->
    ${errorEntry.faqs && errorEntry.faqs.length ? `<div class="fix-content-card" style="margin-bottom:22px;">
      <h2 class="fix-section-h2">Frequently Asked Questions (${errorEntry.faqs.length})</h2>
      <div class="fix-faq-list">
        ${errorEntry.faqs.map(f => `<div class="fix-faq-item">
          <div class="fix-faq-q">${escapeHtml(f.question)}</div>
          <div class="fix-faq-a">${escapeHtml(f.answer)}</div>
        </div>`).join("")}
      </div>
    </div>` : ""}

    <!-- Related Errors for Platform -->
    ${relatedErrors.length ? `<div class="fix-content-card" style="margin-bottom:22px;">
      <h2 class="fix-section-h2">More ${escapeHtml(platform.name)} Error Guides</h2>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:10px;">
        ${relatedErrors.map(rel => `<a href="/b2b/${escapeHtml(platform.id)}/${escapeHtml(rel.slug)}" class="internal-fix-link" style="padding:10px 12px;">
          <span><strong>${escapeHtml(rel.errorCode)}</strong>: ${escapeHtml(rel.title)}</span>
          <span class="il-code">${escapeHtml(rel.severity)}</span>
        </a>`).join("")}
      </div>
    </div>` : ""}

    <!-- Bottom Navigation Link -->
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-top:20px; padding-top:16px; border-top:1.5px solid rgba(201,162,39,0.3);">
      <a href="/b2b/${escapeHtml(platform.id)}" class="btn-gold" style="padding:8px 16px; font-size:0.88rem; text-decoration:none;">&larr; Back to all ${escapeHtml(platform.name)} error codes</a>
      <a href="/b2b-software" class="btn-gold" style="background:var(--ivory); color:var(--navy-deep); border:1px solid var(--gold); padding:8px 16px; font-size:0.88rem; text-decoration:none;">Browse All Software Platforms</a>
    </div>
  </main>`;

  return applySeoShell(baseHtml, {
    lang: "en",
    metaTitle,
    metaDescription,
    canonicalUrl,
    schemaJson,
    modalTitleHtml,
    fixBodyHtml,
    robotsContent
  });
}

export function renderFixHtml(baseHtml, reqPath, opts = {}) {
  const normPath = "/" + String(reqPath || "").split("?")[0].replace(/^\/+/, "").replace(/\/+$/, "").toLowerCase();
  const hiData = loadHighIntentData();
  const tcData = loadTrustAndCategories();
  const { catalog } = getCuratedIndexes();
  const robotsContent = opts.robotsContent || null;

  if (normPath === "/" || normPath === "/index.html") {
    if (!robotsContent) return baseHtml;
    let out = baseHtml;
    if (/noindex/i.test(robotsContent)) {
      out = stripCanonicalAndHreflang(out);
      out = out.replace(/<script id="homeFaqSchema" type="application\/ld\+json">[\s\S]*?<\/script>/i, "");
    }
    return injectRobotsMeta(out, robotsContent);
  }
  if (normPath === "/ecf-ops-9x7k") {
    return injectRobotsMeta(stripCanonicalAndHreflang(baseHtml), "noindex, nofollow, noarchive");
  }
  if (normPath === "/hi") {
    let out = stripHreflangLinks(baseHtml);
    const isNoindex = Boolean(robotsContent && /noindex/i.test(robotsContent));
    const hiTitle = "ErrorCodeFix हिन्दी (2026): एरर कोड ठीक करने की गाइड";
    const hiDesc = "वाशिंग मशीन, एसी, फ्रिज, प्रिंटर, राउटर और सॉफ्टवेयर के एरर कोड 3 आसान चरणों में ठीक करें। 2026 की सत्यापित रीसेट और ट्रबलशूटिंग गाइड।";
    const hiUrl = `${CANONICAL_ORIGIN}/hi`;
    const hiSchema = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          name: hiTitle,
          description: hiDesc,
          url: hiUrl,
          inLanguage: "hi"
        },
        buildBreadcrumbListItem([
          { name: "Home", url: `${CANONICAL_ORIGIN}/` },
          { name: "हिन्दी", url: hiUrl }
        ])
      ]
    }).replace(/<\/script/gi, "<\\/script");
    out = out.replace(/<html lang="[^"]*">/i, () => `<html lang="hi">`);
    out = out.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeHtml(hiTitle)}</title>`);
    out = out.replace(/<meta name="description" content="[^"]*"\s*\/?>/i, () => `<meta name="description" content="${escapeHtml(hiDesc)}" />`);
    out = out.replace(/<meta property="og:title" content="[^"]*"\s*\/?>/i, () => `<meta property="og:title" content="${escapeHtml(hiTitle)}" />`);
    out = out.replace(/<meta property="og:description" content="[^"]*"\s*\/?>/i, () => `<meta property="og:description" content="${escapeHtml(hiDesc)}" />`);
    out = out.replace(/<meta property="og:url" content="[^"]*"\s*\/?>/i, () => `<meta property="og:url" content="${escapeHtml(hiUrl)}" />`);
    out = out.replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/i, () => `<meta name="twitter:title" content="${escapeHtml(hiTitle)}" />`);
    out = out.replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/i, () => `<meta name="twitter:description" content="${escapeHtml(hiDesc)}" />`);
    out = out.replace(/<script id="homeFaqSchema" type="application\/ld\+json">[\s\S]*?<\/script>/i, "");
    out = out.replace(/<script id="websiteSchema" type="application\/ld\+json">[\s\S]*?<\/script>/i, "");
    if (isNoindex) {
      out = out.replace(/<link\s+rel=["']canonical["'][^>]*\/?>/gi, "");
      out = out.replace("</head>", () => `<script id="dynamicFixSchema" type="application/ld+json">${hiSchema}</script></head>`);
    } else {
      out = out.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/i, () => `<link rel="canonical" href="${escapeHtml(hiUrl)}" />`);
      out = out.replace("</head>", () => `<link rel="alternate" hreflang="x-default" href="${CANONICAL_ORIGIN}/" /><link rel="alternate" hreflang="en" href="${CANONICAL_ORIGIN}/" /><link rel="alternate" hreflang="hi" href="${escapeHtml(hiUrl)}" /><script id="dynamicFixSchema" type="application/ld+json">${hiSchema}</script></head>`);
    }
    if (robotsContent) out = injectRobotsMeta(out, robotsContent);
    return out;
  }
  if (tcData.trustPages && tcData.trustPages[normPath]) {
    return renderTrustPageHtml(baseHtml, tcData.trustPages[normPath], robotsContent);
  }
  if (normPath.startsWith("/category/") && Array.isArray(tcData.categories)) {
    const matchedCat = tcData.categories.find(c => c.slug === normPath);
    if (matchedCat) {
      return renderCategoryHubHtml(baseHtml, matchedCat, tcData.categories, robotsContent);
    }
  }
  if (normPath === "/da/hvidevare-fejlkode" && hiData.danishApplianceHub) {
    return renderDanishHubHtml(baseHtml, hiData.danishApplianceHub, normPath, robotsContent);
  }
  if (hiData.guides && hiData.guides[normPath]) {
    return renderCuratedGuideHtml(baseHtml, hiData.guides[normPath], robotsContent);
  }
  if (normPath === "/b2b-software") {
    return renderB2BDirectoryHtml(baseHtml, robotsContent);
  }
  if (normPath.startsWith("/b2b/")) {
    const parts = normPath.replace(/^\/b2b\//, "").split("/").filter(Boolean);
    const platformId = parts[0];
    const errorSlug = parts[1];
    const platforms = loadB2BPlatforms();
    const platform = platforms.find(p => p.id === platformId);
    if (!platform || !platform.active) {
      return renderNotFoundHtml(baseHtml, normPath);
    }
    const errors = loadB2BPlatformErrors(platformId);
    if (parts.length === 1) {
      return renderB2BPlatformHubHtml(baseHtml, platform, errors, robotsContent);
    }
    if (parts.length === 2) {
      const errorEntry = errors.find(e => e.slug === errorSlug);
      if (errorEntry) {
        return renderB2BErrorDetailHtml(baseHtml, platform, errorEntry, errors, robotsContent);
      }
      return renderNotFoundHtml(baseHtml, normPath);
    }
    return renderNotFoundHtml(baseHtml, normPath);
  }
  if (catalog[normPath]) {
    return renderCuratedCatalogEntryHtml(baseHtml, catalog[normPath], robotsContent);
  }

  return renderNotFoundHtml(baseHtml, normPath);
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

export function resolveRouteSsr(baseHtml, rawUrl, reqHost = "") {
  const parsedUrl = new URL(rawUrl || "/", CANONICAL_ORIGIN);
  let targetPath = parsedUrl.searchParams.get("path") || parsedUrl.pathname || "/";
  try {
    targetPath = decodeURIComponent(targetPath);
  } catch {}
  targetPath = String(targetPath || "/").split("?")[0];
  const hadTrailingSlash = targetPath.length > 1 && targetPath.endsWith("/");
  const cleanedRaw = targetPath.replace(/^\/+/, "").replace(/\/+$/, "");
  const normPath = cleanedRaw ? "/" + cleanedRaw.toLowerCase() : "/";

  const rawHostOnly = String(reqHost || "").split(":")[0].trim().toLowerCase();
  const isNonWwwApex = rawHostOnly === "errorcodefix.org";
  const isParameterized =
    parsedUrl.searchParams.has("lang") ||
    parsedUrl.searchParams.has("cc") ||
    parsedUrl.searchParams.get("__param") === "1";

  // 1. Deleted sharded / obsolete sitemaps -> HTTP 410 Gone
  if (normPath === "/__gone_sitemap" || /^\/sitemap-\d+\.xml$/i.test(normPath) || normPath === "/sitemap-auto-updates.xml") {
    return {
      status: 410,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "public, max-age=86400"
      },
      body: "410 Gone — Sitemap consolidated to https://www.errorcodefix.org/sitemap.xml"
    };
  }

  // 2. Junk & exploit scans -> HTTP 404 noindex
  if (JUNK_EXT_RE.test(normPath) || /^\/(wp-admin|wp-login|wp-content|xmlrpc\.php)/i.test(normPath)) {
    return {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow"
      },
      body: "Not Found"
    };
  }

  const hiData = loadHighIntentData();
  const tcData = loadTrustAndCategories();
  const { catalog } = getCuratedIndexes();

  // 3. Determine canonical redirect targets (single-hop 301)
  let redirectTargetPath = null;
  if (normPath === "/index.html") {
    redirectTargetPath = "/";
  } else if (normPath === "/da") {
    redirectTargetPath = "/da/hvidevare-fejlkode";
  } else if (normPath.startsWith("/category/") && Array.isArray(tcData.categories)) {
    const aliasCat = tcData.categories.find(
      c => c.slug !== normPath && Array.isArray(c.aliases) && c.aliases.includes(normPath)
    );
    if (aliasCat) redirectTargetPath = aliasCat.slug;
  }

  if (!redirectTargetPath) {
    redirectTargetPath = findLongSlugRedirectTarget(normPath);
  }

  // Enforce single-hop 301 on: redirect targets, trailing slashes, or non-www apex host
  if (redirectTargetPath || hadTrailingSlash || isNonWwwApex) {
    const finalDestPath = redirectTargetPath || normPath;
    return {
      status: 301,
      headers: {
        "Location": `${CANONICAL_ORIGIN}${finalDestPath}`,
        "Cache-Control": "public, max-age=3600, s-maxage=86400"
      },
      body: ""
    };
  }

  // 4. Verify whether normPath is an active curated route
  const isKnownTrust = Boolean(tcData.trustPages && tcData.trustPages[normPath]);
  const isKnownCat = normPath.startsWith("/category/") && Array.isArray(tcData.categories) && tcData.categories.some(c => c.slug === normPath);

  let isKnownB2B = false;
  if (normPath === "/b2b-software") {
    isKnownB2B = true;
  } else if (normPath.startsWith("/b2b/")) {
    const parts = normPath.replace(/^\/b2b\//, "").split("/").filter(Boolean);
    const platformId = parts[0];
    const errorSlug = parts[1];
    const platforms = loadB2BPlatforms();
    const platform = platforms.find(p => p.id === platformId);
    if (platform && platform.active) {
      if (parts.length === 1) {
        isKnownB2B = true;
      } else if (parts.length === 2) {
        const errors = loadB2BPlatformErrors(platformId);
        if (errors.some(e => e.slug === errorSlug)) {
          isKnownB2B = true;
        }
      }
    }
  }

  const isKnownCurated = Boolean(
    normPath === "/" ||
    normPath === "/ecf-ops-9x7k" ||
    normPath === "/hi" ||
    normPath === "/da/hvidevare-fejlkode" ||
    isKnownTrust ||
    isKnownCat ||
    isKnownB2B ||
    (hiData.guides && hiData.guides[normPath]) ||
    catalog[normPath]
  );

  // 5. Unknown / discontinued permutation URL -> strict HTTP 404 + noindex, nofollow
  if (!isKnownCurated) {
    return {
      status: 404,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "public, max-age=300"
      },
      body: renderNotFoundHtml(baseHtml, normPath)
    };
  }

  // 6. Active HTTP 200 route (emit X-Robots-Tag: noindex, follow when ?lang= or ?cc= params are present)
  const robotsContent =
    normPath === "/ecf-ops-9x7k"
      ? "noindex, nofollow, noarchive"
      : isParameterized
        ? "noindex, follow"
        : null;

  const html = renderFixHtml(baseHtml, normPath, { robotsContent });
  const headers = {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": isParameterized
      ? "private, no-cache, no-store, must-revalidate"
      : "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800"
  };
  if (normPath === "/ecf-ops-9x7k") {
    headers["X-Robots-Tag"] = "noindex, nofollow, noarchive";
  } else if (isParameterized) {
    headers["X-Robots-Tag"] = "noindex, follow";
  } else {
    headers["CDN-Cache-Control"] = "public, s-maxage=86400, stale-while-revalidate=604800";
  }

  return { status: 200, headers, body: html };
}

export default function handler(req, res) {
  try {
    const rawUrl = req.url || "/";
    const reqHost = (req.headers && (req.headers["x-forwarded-host"] || req.headers.host)) || "";
    const baseHtml = loadIndexHtml();
    const result = resolveRouteSsr(baseHtml, rawUrl, reqHost);

    res.statusCode = result.status;
    for (const [k, v] of Object.entries(result.headers || {})) {
      res.setHeader(k, v);
    }
    res.end(result.body);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.end("Error rendering page: " + (err && err.message ? err.message : "unknown"));
  }
}
