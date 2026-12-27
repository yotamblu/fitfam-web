"use client";

import { useEffect, useState } from "react";
import { describeNutritionError, nutritionApi, type Food } from "@/lib/nutrition";
import { RowList } from "../primitives";
import { ErrorText, FIELD } from "./parts";

/** Autocomplete over the catalog, with "ask us to add it" when nothing matches. */
export default function FoodSearch({ label, onPick }: { label: string; onPick: (food: Food) => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<{ q: string; foods: Food[] } | null>(null);
  const [asked, setAsked] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const query = q.trim();

  useEffect(() => {
    if (query.length < 2) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      nutritionApi
        .search(query)
        .then((foods) => {
          if (cancelled) return;
          setError(null);
          setResults({ q: query, foods });
        })
        .catch((e) => !cancelled && setError(describeNutritionError(e)));
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const shown = query.length >= 2 && results?.q === query ? results.foods : null;

  return (
    <div className="flex flex-col gap-2">
      <input type="search" value={q} maxLength={40} onChange={(e) => setQ(e.target.value)} placeholder={label} aria-label={label} className={FIELD} />
      <ErrorText>{error}</ErrorText>
      {shown && shown.length > 0 && (
        <RowList>
          {shown.map((f) => (
            <li key={f.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(f);
                  setQ("");
                }}
                className="flex min-h-11 w-full items-center px-4 py-2 text-start text-body-lg hover:bg-white/[0.06]"
              >
                {f.name}
              </button>
            </li>
          ))}
        </RowList>
      )}
      {shown && shown.length === 0 && (
        <p className="text-body-md text-text-secondary">
          {asked === query ? (
            "רשמנו את הבקשה. תודה."
          ) : (
            <>
              לא מצאנו (או שזה לא מתאים להגדרות שלכם).{" "}
              <button
                type="button"
                className="min-h-10 text-ember underline"
                onClick={() => void nutritionApi.requestFood(query).then(() => setAsked(query), (e) => setError(describeNutritionError(e)))}
              >
                בקשה להוסיף
              </button>
            </>
          )}
        </p>
      )}
    </div>
  );
}
