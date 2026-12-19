import React from "react";
import { getAllPlatforms, getAllActivePlatforms } from "@/src/lib/b2b-loader.ts";
import type { B2BCategory } from "@/src/types/b2b-error.ts";

export const metadata = {
  title: "B2B Software & SaaS Error Code Hub — Official Troubleshooting Directory",
  description:
    "Browse verified B2B software and SaaS error code troubleshooting guides across accounting, e-commerce, automation, cloud, and business spreadsheets.",
  alternates: {
    canonical: "https://www.errorcodefix.org/b2b-software"
  }
};

const CATEGORIES: B2BCategory[] = [
  "Accounting & Finance",
  "E-Commerce",
  "Automation & CRM",
  "Spreadsheets & BI",
  "Cloud & Payment Gateways"
];

export default function B2BDirectoryPage() {
  const platforms = getAllPlatforms();
  const activePlatforms = getAllActivePlatforms();

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500 mb-6">
        <a href="/" className="hover:text-slate-900 font-semibold">Home</a>
        <span className="mx-2" aria-hidden="true">/</span>
        <span className="text-slate-800 font-medium">B2B Software</span>
      </nav>

      {/* Hero Header */}
      <div className="mb-10 text-center md:text-left">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900 mb-3">
          B2B Software &amp; SaaS Troubleshooting Hub
        </h1>
        <p className="text-base md:text-lg text-slate-600 max-w-3xl">
          Verified, developer-grade diagnostic guides, error signature lookups, and step-by-step resolution playbooks across enterprise accounting, cloud infrastructure, automation, e-commerce, and business spreadsheets.
        </p>
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500 font-medium">
          <span>{activePlatforms.length} Active Platforms</span>
          <span aria-hidden="true">·</span>
          <span>Zero-API Static SSR</span>
          <span aria-hidden="true">·</span>
          <span>Updated December 2026</span>
        </div>
      </div>

      {/* Platforms Grouped by Category */}
      <div className="space-y-12">
        {CATEGORIES.map((cat) => {
          const groupPlatforms = platforms.filter((p) => p.category === cat);
          if (!groupPlatforms.length) return null;

          return (
            <section key={cat} aria-labelledby={`cat-${cat.replace(/\s+/g, "-")}`}>
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-6">
                <h2
                  id={`cat-${cat.replace(/\s+/g, "-")}`}
                  className="text-xl font-bold text-slate-900"
                >
                  {cat}
                </h2>
                <span className="text-xs text-slate-500 font-medium">
                  {groupPlatforms.filter((p) => p.active).length} of {groupPlatforms.length} active
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {groupPlatforms.map((p) => (
                  <div
                    key={p.id}
                    className={`rounded-xl border p-6 flex flex-col justify-between transition-all ${
                      p.active
                        ? "border-slate-300 bg-white shadow-sm hover:border-amber-500 hover:shadow-md"
                        : "border-slate-200 bg-slate-50 opacity-75"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-3">
                        <span className="text-lg font-bold text-slate-900">{p.name}</span>
                        {p.active ? (
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Active Hub
                          </span>
                        ) : (
                          <span className="text-xs font-medium px-2 py-0.5 rounded text-slate-500 bg-slate-200">
                            Roadmap
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-600 line-clamp-3 mb-4">
                        {p.description}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                      {p.badge && (
                        <span className="text-xs text-slate-500 font-medium">{p.badge}</span>
                      )}
                      {p.active ? (
                        <a
                          href={`/b2b/${p.id}`}
                          className="inline-flex items-center text-xs font-semibold text-amber-700 hover:text-amber-800"
                        >
                          Browse Errors &rarr;
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">Coverage in Progress</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
