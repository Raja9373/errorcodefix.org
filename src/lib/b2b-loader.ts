import fs from "fs";
import path from "path";
import type { B2BErrorEntry, B2BPlatform } from "../types/b2b-error.ts";

let cachedPlatforms: B2BPlatform[] | null = null;
let cachedErrorsByPlatform: Map<string, B2BErrorEntry[]> | null = null;

function getB2BDataDir(): { platformsPath: string; errorsDir: string } {
  const cwd = process.cwd();
  const candidates = [
    {
      platformsPath: path.join(cwd, "src", "data", "b2b", "platforms.json"),
      errorsDir: path.join(cwd, "src", "data", "b2b", "errors")
    },
    {
      platformsPath: path.join(cwd, "data", "b2b", "platforms.json"),
      errorsDir: path.join(cwd, "data", "b2b", "errors")
    }
  ];

  for (const c of candidates) {
    if (fs.existsSync(c.platformsPath)) {
      return c;
    }
  }
  return candidates[0];
}

/**
 * Loads all registered platforms from src/data/b2b/platforms.json
 */
export function getAllPlatforms(): B2BPlatform[] {
  if (cachedPlatforms) return cachedPlatforms;
  const { platformsPath } = getB2BDataDir();
  try {
    if (fs.existsSync(platformsPath)) {
      const raw = fs.readFileSync(platformsPath, "utf8");
      cachedPlatforms = JSON.parse(raw) as B2BPlatform[];
      return cachedPlatforms;
    }
  } catch (err) {
    console.error("Failed to load B2B platforms registry:", err);
  }
  return [];
}

/**
 * Returns only platforms that have at least 1 published error JSON (active: true)
 */
export function getAllActivePlatforms(): B2BPlatform[] {
  const all = getAllPlatforms();
  return all.filter((p) => p.active === true);
}

/**
 * Loads and validates all errors for a given platform from src/data/b2b/errors/<platform>.json
 */
export function getErrorsByPlatform(platformId: string): B2BErrorEntry[] {
  if (!platformId) return [];
  const normalizedPlatform = platformId.trim().toLowerCase();

  if (!cachedErrorsByPlatform) {
    cachedErrorsByPlatform = new Map();
  }

  if (cachedErrorsByPlatform.has(normalizedPlatform)) {
    return cachedErrorsByPlatform.get(normalizedPlatform)!;
  }

  const { errorsDir } = getB2BDataDir();
  const filePath = path.join(errorsDir, `${normalizedPlatform}.json`);

  if (!fs.existsSync(filePath)) {
    cachedErrorsByPlatform.set(normalizedPlatform, []);
    return [];
  }

  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw);
    const validEntries: B2BErrorEntry[] = [];

    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (!item || typeof item !== "object") continue;
        if (!item.slug || !item.errorCode || !item.title) continue;

        const cleanSlug = String(item.slug).trim().toLowerCase().replace(/^\/+|\/+$/g, "");
        validEntries.push({
          slug: cleanSlug,
          platform: normalizedPlatform,
          errorCode: String(item.errorCode).trim(),
          title: String(item.title).trim(),
          metaTitle: String(item.metaTitle || item.title).slice(0, 60),
          metaDescription: String(item.metaDescription || item.quickFixSummary).slice(0, 155),
          severity: item.severity || "Medium",
          affectedVersions: Array.isArray(item.affectedVersions) ? item.affectedVersions : [],
          rawErrorSignature: String(item.rawErrorSignature || ""),
          rootCause: String(item.rootCause || ""),
          quickFixSummary: String(item.quickFixSummary || ""),
          fixSteps: Array.isArray(item.fixSteps) ? item.fixSteps : [],
          preventionTips: Array.isArray(item.preventionTips) ? item.preventionTips : [],
          faqs: Array.isArray(item.faqs) ? item.faqs : [],
          relatedSlugs: Array.isArray(item.relatedSlugs) ? item.relatedSlugs : [],
          lastUpdated: String(item.lastUpdated || new Date().toISOString().slice(0, 10))
        });
      }
    }

    cachedErrorsByPlatform.set(normalizedPlatform, validEntries);
    return validEntries;
  } catch (err) {
    console.error(`Error loading B2B errors for ${normalizedPlatform}:`, err);
    cachedErrorsByPlatform.set(normalizedPlatform, []);
    return [];
  }
}

/**
 * Retrieves a single specific error entry by platform and slug
 */
export function getB2BError(platformId: string, slug: string): B2BErrorEntry | null {
  if (!platformId || !slug) return null;
  const cleanSlug = slug.trim().toLowerCase().replace(/^\/+|\/+$/g, "");
  const list = getErrorsByPlatform(platformId);
  return list.find((e) => e.slug === cleanSlug) || null;
}

/**
 * Returns all indexable B2B URL paths:
 * - /b2b-software/
 * - /b2b/[platform]/ for all active platforms
 * - /b2b/[platform]/[slug]/ for all published errors
 */
export function getAllB2BPaths(): string[] {
  const paths: string[] = ["/b2b-software"];
  const activePlatforms = getAllActivePlatforms();

  for (const plat of activePlatforms) {
    paths.push(`/b2b/${plat.id}`);
    const errors = getErrorsByPlatform(plat.id);
    for (const err of errors) {
      paths.push(`/b2b/${plat.id}/${err.slug}`);
    }
  }

  return paths;
}

/**
 * Next.js App Router compatible static parameter generator
 * Usage in app/b2b/[platform]/[slug]/page.tsx:
 * export async function generateStaticParams() { return generateStaticParams(); }
 */
export function generateStaticParams(): Array<{ platform: string; slug: string }> {
  const params: Array<{ platform: string; slug: string }> = [];
  const activePlatforms = getAllActivePlatforms();

  for (const plat of activePlatforms) {
    const errors = getErrorsByPlatform(plat.id);
    for (const err of errors) {
      params.push({
        platform: plat.id,
        slug: err.slug
      });
    }
  }

  return params;
}
