import React from "react";
import { getAllActivePlatforms, getErrorsByPlatform } from "@/src/lib/b2b-loader.ts";

function notFound(): never {
  const error = new Error("NEXT_NOT_FOUND");
  (error as unknown as { digest: string }).digest = "NEXT_NOT_FOUND";
  throw error;
}

export async function generateStaticParams() {
  const active = getAllActivePlatforms();
  return active.map((p) => ({
    platform: p.id
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ platform: string }> }) {
  const { platform } = await params;
  const active = getAllActivePlatforms();
  const current = active.find((p) => p.id === platform.toLowerCase());
  if (!current) return {};

  return {
    title: `${current.name} Error Codes & Troubleshooting Hub (2026)`,
    description: `Fix ${current.name} error codes fast. Comprehensive troubleshooting guides, severity ratings, affected versions, and official fix steps.`,
    alternates: {
      canonical: `https://www.errorcodefix.org/b2b/${current.id}`
    }
  };
}

export default async function PlatformSubHubPage({ params }: { params: Promise<{ platform: string }> }) {
  const { platform } = await params;
  const active = getAllActivePlatforms();
  const current = active.find((p) => p.id === platform.toLowerCase());

  if (!current) {
    notFound();
  }

  const errors = getErrorsByPlatform(current.id);

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500 mb-6">
        <a href="/" className="hover:text-slate-900 font-semibold">Home</a>
        <span className="mx-2" aria-hidden="true">/</span>
        <a href="/b2b-software" className="hover:text-slate-900 font-semibold">B2B Software</a>
        <span className="mx-2" aria-hidden="true">/</span>
        <span className="text-slate-800 font-medium">{current.name}</span>
      </nav>

      {/* Header */}
      <div className="border-b border-slate-200 pb-8 mb-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold text-slate-900">{current.name} Error Codes &amp; Fixes</h1>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-800">
              {current.category}
            </span>
          </div>
          {current.docsUrl && (
            <a
              href={current.docsUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-medium text-slate-600 hover:text-slate-900 underline"
            >
              Official Documentation &rarr;
            </a>
          )}
        </div>
        <p className="text-base text-slate-600 max-w-3xl">{current.description}</p>
      </div>

      {/* Errors List */}
      <div className="space-y-4">
        {errors.map((err) => (
          <article
            key={err.slug}
            className="border border-slate-200 rounded-xl p-6 bg-white hover:border-slate-300 hover:shadow-sm transition-all"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold px-2.5 py-0.5 rounded bg-slate-900 text-amber-400">
                  {err.errorCode}
                </span>
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded ${
                    err.severity === "Critical"
                      ? "bg-red-50 text-red-700 border border-red-200"
                      : err.severity === "High"
                      ? "bg-amber-50 text-amber-700 border border-amber-200"
                      : "bg-blue-50 text-blue-700 border border-blue-200"
                  }`}
                >
                  {err.severity}
                </span>
              </div>
              <time className="text-xs text-slate-400">Updated {err.lastUpdated}</time>
            </div>

            <h2 className="text-lg font-bold text-slate-900 mb-2">
              <a href={`/b2b/${current.id}/${err.slug}`} className="hover:text-amber-700">
                {err.title}
              </a>
            </h2>

            <p className="text-sm text-slate-600 mb-4">{err.quickFixSummary}</p>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-slate-500">
                <span className="font-medium text-slate-700">Applies to:</span>
                {err.affectedVersions.map((v) => (
                  <span key={v} className="bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                    {v}
                  </span>
                ))}
              </div>
              <a
                href={`/b2b/${current.id}/${err.slug}`}
                className="font-semibold text-amber-700 hover:text-amber-800"
              >
                View 3-Step Fix &rarr;
              </a>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
