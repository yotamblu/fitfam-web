"use client";

import { useState } from "react";
import { GOALS, type Goal, type Overview } from "@/lib/nutrition";
import Button from "../../ui/Button";
import { Card, Figure } from "../primitives";
import { Choice, ErrorText, Pick } from "./parts";

export default function GoalView({ overview, busy, error, onBuild }: { overview: Overview; busy: boolean; error: string | null; onBuild: (goal: Goal, meals: number) => void }) {
  const [goal, setGoal] = useState<Goal | null>(overview.profile?.goal ?? null);
  const [meals, setMeals] = useState(overview.profile?.mealsPerDay ?? 3);
  const target = goal ? overview.targets[goal] : undefined;

  return (
    <div className="ff-rise-in flex flex-col gap-4 lg:max-w-xl">
      <h1 className="font-heading text-headline-md font-bold">מה המטרה?</h1>
      {GOALS.map((g) => (
        <Choice key={g.id} on={goal === g.id} title={g.title} text={g.text} onClick={() => setGoal(g.id)} />
      ))}

      <div>
        <p className="mb-2 text-body-md text-text-secondary">כמה ארוחות ביום?</p>
        <div className="flex gap-2">
          {[3, 4, 5].map((n) => (
            <Pick key={n} on={meals === n} onClick={() => setMeals(n)}>
              <span className="inline-block min-w-8">{n}</span>
            </Pick>
          ))}
        </div>
      </div>

      {target && (
        <Card className="flex flex-col gap-3 p-4">
          <p className="text-body-md text-text-secondary">היעד היומי (הערכה)</p>
          <div className="flex flex-wrap gap-x-8 gap-y-3">
            <Figure value={target.kcal} label="קלוריות" />
            <Figure value={`${target.proteinG}g`} label="חלבון" />
            <Figure value={`${target.fatG}g`} label="שומן" />
            <Figure value={`${target.carbsG}g`} label="פחמימה" />
          </div>
          <details className="text-body-md text-text-secondary">
            <summary className="flex min-h-10 cursor-pointer items-center font-semibold">איך חישבנו</summary>
            <ul className="flex list-disc flex-col gap-1.5 ps-5">
              <li>במנוחה מלאה הגוף צריך בערך <span dir="ltr">{target.restingKcal}</span> קלוריות (נוסחת Mifflin-St Jeor לפי מין, גיל, גובה ומשקל).</li>
              <li>עם היום-יום והאימונים: בערך <span dir="ltr">{target.maintenanceKcal}</span>.</li>
              <li>
                {goal === "cut" ? "לחיטוב מורידים בערך 15-20%, בקצב מתון." : goal === "mass" ? "למסה מוסיפים בערך 5-15%." : "לשמירה נשארים בסביבה הזו."}
              </li>
              {target.floorApplied && <li>העלינו את היעד לרצפה הבטוחה. לא יורדים מתחתיה.</li>}
              <li>זו הערכה. אחרי שבועיים-שלושה כדאי להסתכל על מגמת המשקל ולהתאים.</li>
            </ul>
          </details>
        </Card>
      )}

      <ErrorText>{error}</ErrorText>
      <Button size="lg" fullWidth disabled={!goal || busy || overview.remainingToday <= 0} onClick={() => goal && onBuild(goal, meals)}>
        {busy ? "בונה תפריט…" : "בניית תפריט"}
      </Button>
      <p className="text-label-md text-text-muted">
        {overview.remainingToday > 0 ? `נשארו היום ${overview.remainingToday} מתוך ${overview.dailyLimit} בניות.` : "נגמרו הבניות להיום. אפשר להמשיך מחר."}
      </p>
    </div>
  );
}
