import React from "react";
import { getAllActivePlatforms, getB2BError, generateStaticParams as loadStaticParams } from "@/src/lib/b2b-loader.ts";

function notFound(): never {
  const error = new Error("NEXT_NOT_FOUND");
  (error as unknown as { digest: string }).digest = "NEXT_NOT_FOUND";
  throw error;
}

export async function generateStaticParams() {
  return loadStaticParams();
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ platform: string; slug: string }>;
}) {
  const { platform, slug } = await params;
  const errorEntry = getB2BError(platform, slug);
  if (!errorEntry) return {};

  return {
    title: errorEntry.metaTitle,
    description: errorEntry.metaDescription,
    alternates: {
      canonical: `https://www.errorcodefix.org/b2b/${errorEntry.platform}/${errorEntry.slug}`
    }
  };
}

export default async function IndividualB2BErrorPage({
  params
}: {
  params: Promise<{ platform: string; slug: string }>;
}) {
  const { platform, slug } = await params;
  const errorEntry = getB2BError(platform, slug);
  if (!errorEntry) {
    notFound();
  }

  const platforms = getAllActivePlatforms();
  const currentPlatform = platforms.find((p) => p.id === errorEntry.platform);

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500 mb-6">
        <a href="/" className="hover:text-slate-900 font-semibold">Home</a>
        <span className="mx-2" aria-hidden="true">/</span>
        <a href="/b2b-software" className="hover:text-slate-900 font-semibold">B2B Software</a>
        <span className="mx-2" aria-hidden="true">/</span>
        <a href={`/b2b/${errorEntry.platform}`} className="hover:text-slate-900 font-semibold">
          {currentPlatform?.name || errorEntry.platform}
        </a>
        <span className="mx-2" aria-hidden="true">/</span>
        <span className="text-slate-800 font-medium">{errorEntry.errorCode}</span>
      </nav>

      {/* Header */}
      <header className="mb-8 border-b border-slate-200 pb-6">
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <span className="font-mono text-sm font-bold px-3 py-1 rounded bg-slate-900 text-amber-400">
            {errorEntry.errorCode}
          </span>
          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded ${
              errorEntry.severity === "Critical"
                ? "bg-red-50 text-red-700 border border-red-200"
                : errorEntry.severity === "High"
                ? "bg-amber-50 text-amber-700 border border-amber-200"
                : "bg-blue-50 text-blue-700 border border-blue-200"
            }`}
          >
            {errorEntry.severity} Severity
          </span>
          <span className="text-xs text-slate-500">Updated {errorEntry.lastUpdated}</span>
        </div>

        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-3">{errorEntry.title}</h1>
        <p className="text-base text-slate-700 leading-relaxed">{errorEntry.quickFixSummary}</p>
      </header>

      {/* Raw Error Signature */}
      <section className="mb-8">
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-2">
          Exact Error Signature / Log Output
        </h2>
        <div className="bg-slate-950 text-slate-100 p-4 rounded-xl font-mono text-xs overflow-x-auto border border-slate-800">
          <pre>{errorEntry.rawErrorSignature}</pre>
        </div>
      </section>

      {/* Root Cause */}
      <section className="mb-8">
        <h2 className="text-xl font-bold text-slate-900 mb-3">Root Cause Analysis</h2>
        <div className="bg-slate-50 border border-slate-200 p-5 rounded-xl text-sm text-slate-700 leading-relaxed">
          {errorEntry.rootCause}
        </div>
      </section>

      {/* Step by Step Fix */}
      <section className="mb-8">
        <h2 className="text-xl font-bold text-slate-900 mb-4">Step-by-Step Resolution Guide</h2>
        <div className="space-y-4">
          {errorEntry.fixSteps.map((step) => (
            <div key={step.stepNumber || step.step || 1} className="border border-slate-200 rounded-xl p-5 bg-white">
              <h3 className="text-base font-bold text-slate-900 mb-2">
                Step {step.stepNumber || step.step}: {step.title}
              </h3>
              <p className="text-sm text-slate-600 mb-3">{step.details || step.instruction}</p>
              {(step.commandOrSnippet || step.codeSnippet) && (
                <div className="bg-slate-900 text-slate-100 p-3 rounded-lg font-mono text-xs overflow-x-auto">
                  <pre>{step.commandOrSnippet || step.codeSnippet}</pre>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Prevention Tips */}
      {errorEntry.preventionTips.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xl font-bold text-slate-900 mb-3">Prevention Best Practices</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700">
            {errorEntry.preventionTips.map((tip, idx) => (
              <li key={idx}>{tip}</li>
            ))}
          </ul>
        </section>
      )}

      {/* FAQs */}
      {errorEntry.faqs.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {errorEntry.faqs.map((faq, idx) => (
              <div key={idx} className="border border-slate-200 rounded-lg p-4 bg-slate-50">
                <h3 className="text-sm font-bold text-slate-900 mb-1">{faq.question}</h3>
                <p className="text-sm text-slate-600">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Related Error Codes */}
      {errorEntry.relatedSlugs.length > 0 && (
        <section className="mt-8 pt-6 border-t border-slate-200">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">
            Related {currentPlatform?.name || errorEntry.platform} Error Codes
          </h2>
          <div className="flex flex-wrap gap-2">
            {errorEntry.relatedSlugs.map((relSlug) => (
              <a
                key={relSlug}
                href={`/b2b/${errorEntry.platform}/${relSlug}`}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800"
              >
                {relSlug} &rarr;
              </a>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
