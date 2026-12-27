"use client";

import type { ReactNode } from "react";

export const FIELD =
  "h-12 w-full rounded-xl bg-white/[0.07] px-4 text-body-lg text-text-primary placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember";

/** A toggle shaped like a chip; at least 40px tall so it is easy to tap. */
export function Pick({ on, onClick, children, disabled }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      disabled={disabled}
      className={`min-h-10 rounded-xl px-3.5 py-2 text-body-md font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember disabled:opacity-60 ${
        on ? "bg-ember/15 text-ember shadow-[inset_0_0_0_1px_var(--color-ember)]" : "bg-white/[0.07] text-text-primary hover:bg-white/[0.11]"
      }`}
    >
      {children}
    </button>
  );
}

/** A full-width single choice with a title and an explanation. */
export function Choice({ on, onClick, title, text }: { on: boolean; onClick: () => void; title: string; text?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`w-full rounded-2xl p-4 text-start transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember ${
        on ? "bg-ember/15 shadow-[inset_0_0_0_1px_var(--color-ember)]" : "bg-surface-raised hover:bg-white/[0.07]"
      }`}
    >
      <span className="block font-heading text-headline-sm font-bold">{title}</span>
      {text && <span className="mt-0.5 block text-body-md text-text-secondary">{text}</span>}
    </button>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  return children ? (
    <p role="alert" className="text-body-md text-ember">
      {children}
    </p>
  ) : null;
}

export const SOURCE_NOTE = "הערכים התזונתיים מבוססים על מאגר ״צמרת״ של משרד הבריאות (data.gov.il).";
export const ALLERGY_NOTE =
  "סימון האלרגנים נעשה בלי בדיקה מקצועית ועלול לפספס רכיב. אם יש לכם אלרגיה, האחריות לבדוק כל מוצר ואת התווית שלו היא שלכם.";
