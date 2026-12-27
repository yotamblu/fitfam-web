"use client";

import { useState } from "react";
import { GOALS, GROUP_NAMES, stateNote, type Food, type Menu, type RemoveReason, type Shortage } from "@/lib/nutrition";
import Button from "../../ui/Button";
import { Card, Figure, SectionTitle } from "../primitives";
import { ALLERGY_NOTE, ErrorText, Pick, SOURCE_NOTE } from "./parts";

type Props = {
  menu: Menu | null;
  shortage: Shortage | null;
  /** what is being worked on: "menu", "meal-<n>" or "amounts" */
  busy: string | null;
  error: string | null;
  onSwap: (position: number) => void;
  onRemove: (foodId: number, reason: RemoveReason) => void;
  onAgain: () => void;
  onFavorite: () => void;
  onAdd: (food: Food) => void;
};

function shortageText(s: Shortage): string {
  if (s.kind === "protein" && s.reachableProteinG != null) {
    return `עם מה שסימנת אפשר להגיע ל-${s.reachableProteinG} ג׳ חלבון מתוך ${s.targetProteinG}.`;
  }
  if (s.kind === "too_little_energy") return "עם מה שסימנת אין מספיק אוכל כדי להגיע ליעד הקלוריות.";
  if (s.kind === "too_much_energy") return "עם המצרכים האלה קשה להישאר בתוך יעד הקלוריות.";
  if (s.kind === "fat") return "עם מה שסימנת חסר שומן.";
  return "עם מה שסימנת אי אפשר להגיע לכל היעדים יחד.";
}

export default function MenuView({ menu, shortage, busy, error, onSwap, onRemove, onAgain, onFavorite, onAdd }: Props) {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="ff-rise-in flex flex-col gap-4 lg:max-w-3xl">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-heading text-headline-md font-bold">הצעה לתפריט</h1>
        {menu && (
          <Pick on={menu.favorite} onClick={onFavorite}>
            {menu.favorite ? "★ שמור" : "☆ שמירה"}
          </Pick>
        )}
      </div>

      {shortage && (
        <Card className="flex flex-col gap-3 p-4">
          <p className="text-body-lg">
            {shortageText(shortage)} {menu ? "זה התפריט הקרוב ביותר." : "לא בנינו תפריט, כדי לא לרדת מתחת למינימום הבטוח."}
          </p>
          {shortage.suggestions.length > 0 && (
            <>
              <p className="text-body-md text-text-secondary">
                אפשר להוסיף {shortage.kind === "protein" ? GROUP_NAMES.PROTEIN : "מצרך"} ולבנות שוב:
              </p>
              <div className="flex flex-wrap gap-2">
                {shortage.suggestions.map((f) => (
                  <Pick key={f.id} on={false} onClick={() => onAdd(f)}>
                    + {f.name}
                  </Pick>
                ))}
              </div>
            </>
          )}
        </Card>
      )}

      {menu && (
        <>
          <Card className="flex flex-col gap-3 p-4">
            <p className="text-body-md text-text-secondary">
              {GOALS.find((g) => g.id === menu.goal)?.title} · סה״כ ליום{!menu.onTarget && " · לא מגיע ליעד"}
            </p>
            <div className="flex flex-wrap gap-x-8 gap-y-3">
              <Figure value={Math.round(menu.totals.kcal)} label={`קלוריות (יעד ${menu.target.kcal})`} />
              <Figure value={`${Math.round(menu.totals.protein)}g`} label={`חלבון (יעד ${menu.target.proteinG})`} />
              <Figure value={`${Math.round(menu.totals.fat)}g`} label="שומן" />
              <Figure value={`${Math.round(menu.totals.carbs)}g`} label="פחמימה" />
            </div>
          </Card>

          {menu.meals.map((meal, m) => {
            const kcal = meal.items.reduce((sum, i) => sum + i.kcal, 0);
            const protein = meal.items.reduce((sum, i) => sum + i.protein, 0);
            return (
              <Card key={`${m}-${meal.title}`} className="flex flex-col gap-3 p-4" aria-busy={busy === `meal-${m}`}>
                <SectionTitle>{meal.title}</SectionTitle>
                <p className="text-body-md text-text-secondary">
                  <span dir="ltr">{Math.round(kcal)}</span> קלוריות · <span dir="ltr">{Math.round(protein)}</span> ג׳ חלבון
                </p>
                <ul className="divide-y divide-white/[0.06]">
                  {meal.items.map((item, i) => {
                    const key = `${m}-${i}`;
                    const note = stateNote(item);
                    const label = (
                      <>
                        <span className="min-w-0 text-body-lg">
                          {item.name}
                          {note && <span className="text-body-md text-text-secondary"> ({note})</span>}
                        </span>
                        <span className="shrink-0 text-end text-body-md text-text-secondary">
                          {item.grams > 0 ? (
                            <>
                              <b className="text-text-primary">{Math.round(item.grams)} ג׳</b>
                              {item.measure && <span className="block" dir="rtl">{item.measure}</span>}
                            </>
                          ) : (
                            "לפי הטעם"
                          )}
                        </span>
                      </>
                    );
                    return (
                      <li key={key}>
                        {item.foodId != null && item.grams > 0 ? (
                          <button type="button" aria-expanded={open === key} onClick={() => setOpen(open === key ? null : key)} className="flex min-h-11 w-full items-center justify-between gap-3 py-2 text-start">
                            {label}
                          </button>
                        ) : (
                          <div className="flex min-h-11 items-center justify-between gap-3 py-2">{label}</div>
                        )}
                        {open === key && item.foodId != null && (
                          <div className="flex flex-wrap gap-2 pb-3">
                            {(
                              [
                                ["once", "לא הפעם"],
                                ["never", "לא אוהב בכלל"],
                                ["ran_out", "נגמר לי"],
                              ] as const
                            ).map(([reason, text]) => (
                              <Pick key={reason} on={false} disabled={busy !== null} onClick={() => { setOpen(null); onRemove(item.foodId!, reason); }}>
                                {text}
                              </Pick>
                            ))}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
                {meal.steps.length > 0 && (
                  <ol className="flex list-decimal flex-col gap-1 ps-5 text-body-md text-text-secondary">
                    {meal.steps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                )}
                <Button variant="secondary" disabled={busy !== null} onClick={() => onSwap(m)}>
                  {busy === `meal-${m}` ? "מחליף…" : "החלפת ארוחה"}
                </Button>
              </Card>
            );
          })}
          <p className="text-label-md text-text-muted">לחיצה על מצרך מאפשרת להוריד אותו. הכמויות מחושבות מחדש מיד.</p>
        </>
      )}

      {/* stays above the tab bar, so an error is seen however far down the tap was */}
      {error && (
        <div className="sticky bottom-24 z-20 rounded-2xl bg-surface-raised p-4 shadow-[0_8px_24px_rgba(0,0,0,0.45)] lg:bottom-6">
          <ErrorText>{error}</ErrorText>
        </div>
      )}

      <Button size="lg" fullWidth disabled={busy !== null} onClick={onAgain}>
        {busy === "menu" ? "בונה תפריט…" : "תפריט אחר"}
      </Button>
      <p className="text-label-md text-text-muted">הצעה כללית, לא ייעוץ תזונתי ולא ייעוץ רפואי. {ALLERGY_NOTE} {SOURCE_NOTE}</p>
    </div>
  );
}
