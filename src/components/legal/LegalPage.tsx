"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "@phosphor-icons/react";

export interface LegalSection {
  title: string;
  intro?: ReactNode;
  points?: { label?: string; text: ReactNode }[];
  outro?: ReactNode;
  /** Draws attention to a section readers must not miss. */
  highlight?: boolean;
}

interface LegalPageProps {
  title: string;
  effectiveDate: string;
  intro: ReactNode;
  sections: LegalSection[];
  contact: { text: string; email: string };
  related: { href: string; label: string };
}

export function LegalPage({ title, effectiveDate, intro, sections, contact, related }: LegalPageProps) {
  return (
    <div className="min-h-screen bg-[#f5f5f7] py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-brand-700 transition-all active:scale-[0.95]"
          >
            <ArrowLeft weight="bold" className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>
        </div>

        <div className="rounded-[18px] border border-stone-200 bg-white p-8 sm:p-12 space-y-4 mb-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 border border-brand-200 px-3.5 py-1 text-xs font-medium text-brand-800">
            <ShieldCheck weight="fill" className="h-4 w-4 text-brand-700" />
            <span>Effective {effectiveDate}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-brand font-semibold text-stone-900 tracking-tight">{title}</h1>
          <p className="text-sm text-stone-600 leading-relaxed max-w-3xl">{intro}</p>
        </div>

        <div className="space-y-6 text-sm leading-relaxed text-stone-600">
          {sections.map((section, index) => (
            <section
              key={section.title}
              className={`rounded-[18px] border p-6 sm:p-8 space-y-3 ${
                section.highlight ? "border-brand-200 bg-brand-50/50" : "border-stone-200 bg-white"
              }`}
            >
              <h2 className="text-lg font-semibold text-stone-900">
                {index + 1}. {section.title}
              </h2>
              {section.intro && <p>{section.intro}</p>}
              {section.points && (
                <ul className="list-disc pl-5 space-y-2">
                  {section.points.map((point, i) => (
                    <li key={i}>
                      {point.label && <span className="font-medium text-stone-900">{point.label}: </span>}
                      {point.text}
                    </li>
                  ))}
                </ul>
              )}
              {section.outro && <p>{section.outro}</p>}
            </section>
          ))}
        </div>

        <div className="mt-8 rounded-[18px] bg-stone-900 p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-stone-300">
            {contact.text}{" "}
            <a href={`mailto:${contact.email}`} className="font-medium underline text-brand-400">
              {contact.email}
            </a>
          </div>
          <Link
            href={related.href}
            className="rounded-full bg-brand-600 px-5 py-2.5 text-xs font-medium text-white hover:bg-brand-500 transition-all active:scale-[0.95] shrink-0"
          >
            {related.label}
          </Link>
        </div>
      </div>
    </div>
  );
}
