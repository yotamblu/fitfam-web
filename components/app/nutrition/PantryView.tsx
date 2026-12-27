"use client";

import { useEffect, useRef, useState } from "react";
import { CATEGORIES, GROUP_NAMES, describeNutritionError, nutritionApi, type Food, type Pantry } from "@/lib/nutrition";
import Button from "../../ui/Button";
import { Skeleton } from "../ui";
import { Card, SectionTitle } from "../primitives";
import FoodSearch from "./FoodSearch";
import { ErrorText, FIELD, Pick } from "./parts";

const NO_BAR = "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

export default function PantryView({ onNext }: { onNext: () => void }) {
  const [pantry, setPantry] = useState<Pantry | null>(null);
  const [ids, setIds] = useState<number[]>([]);
  const [excluded, setExcluded] = useState<number[]>([]);
  const [category, setCategory] = useState<string | null>(null);
  const [grid, setGrid] = useState<{ category: string | null; foods: Food[] } | null>(null);
  const [text, setText] = useState("");
  const [parsed, setParsed] = useState<{ matches: Food[]; unmatched: string[] } | null>(null);
  const [chosen, setChosen] = useState<number[]>([]);
  const [asked, setAsked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  // saves run one after the other, so an older one can never overwrite a newer one
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const latest = useRef({ ids: [] as number[], excluded: [] as number[] });

  const apply = (p: Pantry) => {
    setPantry(p);
    latest.current = { ids: p.items.map((f) => f.id), excluded: p.basics.filter((b) => !b.checked).map((b) => b.food.id) };
    setIds(latest.current.ids);
    setExcluded(latest.current.excluded);
  };

  useEffect(() => {
    nutritionApi
      .pantry()
      .then((p) => {
        setError(null);
        apply(p);
      })
      .catch((e) => setError(describeNutritionError(e)));
  }, [attempt]);

  useEffect(() => {
    let cancelled = false;
    nutritionApi
      .search("", category ?? undefined)
      .then((foods) => !cancelled && setGrid({ category, foods }))
      .catch((e) => !cancelled && setError(describeNutritionError(e)));
    return () => {
      cancelled = true;
    };
  }, [category, attempt]);

  const save = (nextIds: number[], nextExcluded: number[]) => {
    latest.current = { ids: nextIds, excluded: nextExcluded };
    setIds(nextIds);
    setExcluded(nextExcluded);
    setSaving((n) => n + 1);
    queue.current = queue.current.then(async () => {
      try {
        const p = await nutritionApi.savePantry(nextIds, nextExcluded);
        setError(null);
        // an answer that is already behind the screen is not applied
        if (latest.current.ids === nextIds && latest.current.excluded === nextExcluded) apply(p);
      } catch (e) {
        setError(describeNutritionError(e));
        await nutritionApi.pantry().then(apply, () => undefined);
      } finally {
        setSaving((n) => n - 1);
      }
    });
  };
  const toggle = (id: number) =>
    save(latest.current.ids.includes(id) ? latest.current.ids.filter((x) => x !== id) : [...latest.current.ids, id], latest.current.excluded);
  const add = (more: number[]) => save([...new Set([...latest.current.ids, ...more])], latest.current.excluded);

  const [names, setNames] = useState<Record<number, string>>({});
  const remember = (foods: Food[]) => setNames((n) => ({ ...n, ...Object.fromEntries(foods.map((f) => [f.id, f.name])) }));
  const nameOf = (id: number) => pantry?.items.find((f) => f.id === id)?.name ?? names[id] ?? grid?.foods.find((f) => f.id === id)?.name ?? "…";

  const parse = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await nutritionApi.parse(text);
      remember(result.matches);
      setParsed(result);
      setChosen(result.matches.map((f) => f.id));
    } catch (e) {
      setError(describeNutritionError(e));
    } finally {
      setBusy(false);
    }
  };

  if (!pantry) {
    return error ? (
      <Card className="flex flex-col gap-3 p-4">
        <ErrorText>{error}</ErrorText>
        <Button variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
          ניסיון נוסף
        </Button>
      </Card>
    ) : (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-12" />
        <Skeleton className="h-40" />
        <Skeleton className="h-24" />
      </div>
    );
  }

  return (
    <div className="ff-rise-in flex flex-col gap-5 lg:max-w-3xl">
      <h1 className="font-heading text-headline-md font-bold">מה יש לך בבית?</h1>

      <FoodSearch label="חיפוש מזון" onPick={(f) => { remember([f]); add([f.id]); }} />

      <Card className="flex flex-col gap-3 p-4">
        <label className="flex flex-col gap-2">
          <span className="text-body-md text-text-secondary">או לכתוב חופשי. בלי פרטים אישיים, רק מצרכים.</span>
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={500} rows={2} placeholder="יש לי ביצים, קוטג׳, אורז ועגבניות" className={`${FIELD} h-auto py-3`} />
        </label>
        <Button variant="secondary" disabled={busy || !text.trim()} onClick={() => void parse()}>
          {busy ? "רגע..." : "זיהוי מצרכים"}
        </Button>
        {parsed && (
          <div className="flex flex-col gap-3">
            {parsed.matches.length > 0 && (
              <>
                <p className="text-body-md">זיהינו. אשרו מה להוסיף:</p>
                <div className="flex flex-wrap gap-2">
                  {parsed.matches.map((f) => (
                    <Pick key={f.id} on={chosen.includes(f.id)} onClick={() => setChosen((c) => (c.includes(f.id) ? c.filter((x) => x !== f.id) : [...c, f.id]))}>
                      {f.name}
                    </Pick>
                  ))}
                </div>
                <Button
                  variant="secondary"
                  disabled={!chosen.length}
                  onClick={() => {
                    add(chosen);
                    setParsed(null);
                    setText("");
                  }}
                >
                  הוספה למזווה ({chosen.length})
                </Button>
              </>
            )}
            {parsed.unmatched.length > 0 && (
              <p className="text-body-md text-text-secondary">
                לא זיהינו:{" "}
                {parsed.unmatched.map((w) => (
                  <button
                    key={w}
                    type="button"
                    disabled={asked.includes(w)}
                    className="ms-2 min-h-10 underline disabled:no-underline"
                    onClick={() => void nutritionApi.requestFood(w).then(() => setAsked((a) => [...a, w]), (e) => setError(describeNutritionError(e)))}
                  >
                    {w} {asked.includes(w) ? "(נרשם)" : "(בקשה להוסיף)"}
                  </button>
                ))}
              </p>
            )}
          </div>
        )}
      </Card>

      {ids.length > 0 && (
        <section className="flex flex-col gap-2">
          <SectionTitle aside={`${ids.length}`}>במזווה</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {ids.map((id) => (
              <Pick key={id} on onClick={() => toggle(id)}>
                {nameOf(id)} ✕
              </Pick>
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <SectionTitle>פריטים נפוצים</SectionTitle>
        <div className={`-mx-gutter flex gap-2 overflow-x-auto px-gutter pb-1 ${NO_BAR}`}>
          <span className="shrink-0"><Pick on={category === null} onClick={() => setCategory(null)}>הכול</Pick></span>
          {CATEGORIES.map(([id, label]) => (
            <span key={id} className="shrink-0 whitespace-nowrap"><Pick on={category === id} onClick={() => setCategory(id)}>{label}</Pick></span>
          ))}
        </div>
        {grid?.category === category ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {grid.foods.map((f) => (
              <Pick key={f.id} on={ids.includes(f.id)} onClick={() => { remember([f]); toggle(f.id); }}>
                {f.name}
              </Pick>
            ))}
          </div>
        ) : (
          <Skeleton className="h-40" />
        )}
      </section>

      <section className="flex flex-col gap-2">
        <SectionTitle>תמיד בבית</SectionTitle>
        <p className="text-body-md text-text-secondary">בטלו מה שאין לכם. חוץ מאלה לא מניחים כלום.</p>
        <div className="flex flex-wrap gap-2">
          {pantry.basics.map(({ food }) => {
            const on = !excluded.includes(food.id);
            return (
              <Pick key={food.id} on={on} onClick={() => save(latest.current.ids, on ? [...latest.current.excluded, food.id] : latest.current.excluded.filter((x) => x !== food.id))}>
                {food.name}
              </Pick>
            );
          })}
        </div>
      </section>

      {/* the live "is it enough" meter, kept in reach while picking */}
      <div className="sticky bottom-24 z-20 flex flex-col gap-2 rounded-2xl bg-surface-raised p-3 shadow-[0_8px_24px_rgba(0,0,0,0.45)] lg:bottom-6" aria-live="polite">
        <ErrorText>{error}</ErrorText>
        {pantry.ready ? (
          <p className="text-body-md text-volt">יש מספיק כדי לבנות תפריט.</p>
        ) : (
          pantry.missing.slice(0, 1).map((m) => (
            <div key={m.group} className="flex flex-col gap-2">
              <p className="text-body-md">
                חסר {GROUP_NAMES[m.group]}
                {m.need > 1 && ` (יש ${m.have} מתוך ${m.need})`}. יש לך אחד מאלה?
              </p>
              <div className={`flex gap-2 overflow-x-auto ${NO_BAR}`}>
                {m.suggestions.map((f) => (
                  <span key={f.id} className="shrink-0 whitespace-nowrap">
                  <Pick key={f.id} on={false} onClick={() => { remember([f]); add([f.id]); }}>
                    + {f.name}
                  </Pick>
                  </span>
                ))}
              </div>
            </div>
          ))
        )}
        <Button fullWidth disabled={!pantry.ready || saving > 0} onClick={onNext}>
          המשך לבחירת מטרה
        </Button>
      </div>
    </div>
  );
}
