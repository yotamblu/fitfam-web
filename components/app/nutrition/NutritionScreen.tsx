"use client";

import { useEffect, useState } from "react";
import { GOALS, describeNutritionError, nutritionApi, type Food, type Goal, type Menu, type MenuResult, type RemoveReason } from "@/lib/nutrition";
import { parseApiDate } from "@/lib/api";
import Button from "../../ui/Button";
import { Card, RowList } from "../primitives";
import { useSession } from "../Session";
import { Skeleton } from "../ui";
import GoalView from "./GoalView";
import MenuView from "./MenuView";
import Onboarding from "./Onboarding";
import PantryView from "./PantryView";
import { ErrorText, Pick } from "./parts";

type View = "menu" | "pantry" | "goal" | "favorites" | "profile";

export default function NutritionScreen() {
  const { nutrition: overview, setNutrition } = useSession();
  const [view, setView] = useState<View | null>(null);
  const [result, setResult] = useState<MenuResult>({ menu: null, shortage: null });
  const [favorites, setFavorites] = useState<Menu[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hasProfile = Boolean(overview?.available && overview.consent && overview.profile);

  useEffect(() => {
    if (!hasProfile || view !== null) return;
    let cancelled = false;
    nutritionApi
      .latest()
      .then((r) => {
        if (cancelled) return;
        setResult(r);
        setView(r.menu ? "menu" : "pantry");
      })
      .catch((e) => {
        if (cancelled) return;
        setError(describeNutritionError(e));
        setView("pantry");
      });
    return () => {
      cancelled = true;
    };
  }, [hasProfile, view]);

  if (!overview?.available) {
    return (
      <Card className="p-5">
        <h1 className="font-heading text-headline-sm font-bold">תזונה</h1>
        <p className="mt-1 text-body-md text-text-secondary">התזונה עדיין לא זמינה עבורכם.</p>
      </Card>
    );
  }
  if (!overview.consent || !overview.profile || view === "profile") {
    return (
      <Onboarding
        overview={overview}
        onCancel={view === "profile" ? () => setView("pantry") : undefined}
        onDone={(o) => {
          setNutrition(o);
          setResult({ menu: null, shortage: null });
          setView("pantry");
        }}
      />
    );
  }

  const refresh = () => void nutritionApi.overview().then(setNutrition, () => undefined);

  const run = async (what: string, work: () => Promise<void>) => {
    setBusy(what);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(describeNutritionError(e));
    } finally {
      setBusy(null);
      refresh();
    }
  };

  const build = (goal: Goal, meals: number, what = "menu") =>
    void run(what, async () => {
      const r = await nutritionApi.generate(goal, meals);
      setResult(r);
      setView("menu");
      window.scrollTo(0, 0);
    });
  const menu = result.menu;
  const goal = menu?.goal ?? overview.profile.goal;
  const meals = menu?.meals.length ?? overview.profile.mealsPerDay ?? 3;

  const change = (what: string, work: () => Promise<MenuResult>) =>
    void run(what, async () => {
      const r = await work();
      setResult(r);
    });

  const nav = (id: View, label: string) => (
    <Pick
      on={view === id}
      onClick={() => {
        setError(null);
        setView(id);
        if (id === "favorites") {
          setFavorites(null);
          nutritionApi.favorites().then(setFavorites, (e) => setError(describeNutritionError(e)));
        }
      }}
    >
      {label}
    </Pick>
  );

  if (view === null) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-10" />
        <Skeleton className="h-28" />
        <Skeleton className="h-56" />
      </div>
    );
  }

  return (
    <>
      <nav aria-label="תזונה" className="flex flex-wrap gap-2">
        {(menu || view === "menu") && nav("menu", "תפריט")}
        {nav("pantry", "מזווה")}
        {nav("goal", "מטרה")}
        {nav("favorites", "שמורים")}
        {nav("profile", "הפרטים שלי")}
      </nav>

      {view === "pantry" && <PantryView onNext={() => { setError(null); setView("goal"); }} />}

      {view === "goal" && <GoalView overview={overview} busy={busy === "menu"} error={error} onBuild={build} />}

      {view === "menu" && (
        <MenuView
          menu={menu}
          shortage={result.shortage}
          busy={busy}
          error={error}
          onSwap={(position) => menu && change(`meal-${position}`, () => nutritionApi.swap(menu.id, position))}
          onRemove={(foodId, reason: RemoveReason) => menu && change("amounts", () => nutritionApi.remove(menu.id, foodId, reason))}
          onAgain={() => (goal ? build(goal, meals) : setView("goal"))}
          onFavorite={() =>
            menu &&
            void run("amounts", async () => {
              await nutritionApi.setFavorite(menu.id, !menu.favorite);
              setResult((r) => ({ ...r, menu: { ...menu, favorite: !menu.favorite } }));
            })
          }
          onAdd={(food: Food) =>
            void run("menu", async () => {
              const pantry = await nutritionApi.pantry();
              await nutritionApi.savePantry(
                [...pantry.items.map((f) => f.id), food.id],
                pantry.basics.filter((b) => !b.checked).map((b) => b.food.id),
              );
              if (!goal) return setView("goal");
              setResult(await nutritionApi.generate(goal, meals));
            })
          }
        />
      )}

      {view === "favorites" && (
        <div className="flex flex-col gap-3 lg:max-w-3xl">
          <h1 className="font-heading text-headline-md font-bold">תפריטים שמורים</h1>
          <ErrorText>{error}</ErrorText>
          {!favorites && !error && <Skeleton className="h-28" />}
          {favorites?.length === 0 && (
            <Card className="flex flex-col gap-3 p-4">
              <p className="text-body-md text-text-secondary">עדיין לא שמרתם תפריט.</p>
              <Button variant="secondary" onClick={() => setView(menu ? "menu" : "goal")}>
                לתפריט
              </Button>
            </Card>
          )}
          {favorites && favorites.length > 0 && (
            <RowList>
              {favorites.map((f) => (
                <li key={f.id}>
                  <button
                    type="button"
                    className="flex w-full flex-col px-4 py-3 text-start hover:bg-white/[0.06]"
                    onClick={() => {
                      setResult({ menu: f, shortage: null });
                      setView("menu");
                    }}
                  >
                    <span className="text-body-lg font-semibold">{f.meals.map((m) => m.title).join(" · ")}</span>
                    <span className="text-body-md text-text-secondary">
                      {GOALS.find((g) => g.id === f.goal)?.title} · {Math.round(f.totals.kcal)} קלוריות · {parseApiDate(f.createdAt).toLocaleDateString("he-IL")}
                    </span>
                  </button>
                </li>
              ))}
            </RowList>
          )}
        </div>
      )}
    </>
  );
}
