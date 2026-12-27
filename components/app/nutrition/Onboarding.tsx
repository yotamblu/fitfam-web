"use client";

import { useState, type ReactNode } from "react";
import { ALLERGENS, describeNutritionError, nutritionApi, type Food, type Overview, type Profile, type ProfileInput } from "@/lib/nutrition";
import NutritionConsentText from "@/components/legal/NutritionConsentText";
import Button from "../../ui/Button";
import { Card } from "../primitives";
import FoodSearch from "./FoodSearch";
import { ALLERGY_NOTE, Choice, ErrorText, FIELD, Pick } from "./parts";

type Step = "consent" | "age" | "declaration" | "sex" | "body" | "activity" | "allergies" | "diet" | "dislikes";
const ORDER: Step[] = ["consent", "age", "declaration", "sex", "body", "activity", "allergies", "diet", "dislikes"];

function Screen({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="ff-rise-in flex flex-col gap-4">
      <div>
        <h1 className="font-heading text-headline-md font-bold">{title}</h1>
        {hint && <p className="mt-1 text-body-md text-text-secondary">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

/** One short question per screen. Under 18 or an unsuitable declaration ends here, and nothing about the body is stored. */
export default function Onboarding({ overview, onDone, onCancel }: { overview: Overview; onDone: (o: Overview) => void; onCancel?: () => void }) {
  const old: Profile | null = overview.profile;
  const [step, setStep] = useState<Step>(overview.consent ? "age" : "consent");
  const [agree, setAgree] = useState(false);
  const [age, setAge] = useState(old ? String(old.age) : "");
  const [stopped, setStopped] = useState<"age" | "health" | null>(null);
  const [sex, setSex] = useState(old?.sex ?? null);
  const [height, setHeight] = useState(old ? String(old.heightCm) : "");
  const [weight, setWeight] = useState(old ? String(old.weightKg) : "");
  const [activity, setActivity] = useState(old?.activity ?? null);
  const [allergens, setAllergens] = useState<string[]>(old?.allergens ?? []);
  const [diet, setDiet] = useState(old?.diet ?? "any");
  const [kosher, setKosher] = useState(old?.kosher ?? false);
  const [saved, setSaved] = useState<Overview | null>(null);
  const [dislikes, setDislikes] = useState<Food[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const next = () => {
    setError(null);
    setStep(ORDER[ORDER.indexOf(step) + 1]);
  };
  const back = () => {
    setError(null);
    setStopped(null);
    setStep(ORDER[ORDER.indexOf(step) - 1]);
  };

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(describeNutritionError(e));
    } finally {
      setBusy(false);
    }
  };

  const saveProfile = () =>
    run(async () => {
      const input: ProfileInput = {
        sex: sex!,
        age: Number(age),
        heightCm: Number(height),
        weightKg: Number(weight),
        activity: activity!,
        diet,
        kosher,
        allergens,
        excludedBasics: old?.excludedBasics ?? [],
        declared: true,
      };
      const result = await nutritionApi.saveProfile(input);
      setDislikes(await nutritionApi.dislikes());
      setSaved(result);
      next();
    });

  if (stopped) {
    return (
      <Screen title={stopped === "age" ? "עוד לא בשבילכם" : "כדאי להתייעץ עם איש מקצוע"}>
        <Card className="p-4 text-body-lg">
          {stopped === "age"
            ? "בגיל הזה הגוף עדיין גדל, ולכן אנחנו לא מחשבים יעדי קלוריות ולא מציעים מסה או חיטוב. אוכל מגוון וארוחות מסודרות זה מצוין, ואם יש שאלה, דיאטן/ית קליני/ת יוכלו לעזור."
            : "במצב כזה תפריט כללי לא מתאים. מומלץ לפנות לדיאטן/ית קליני/ת או לרופא. לא שמרנו שום פרט."}
        </Card>
        <Button variant="secondary" fullWidth onClick={back}>
          חזרה
        </Button>
      </Screen>
    );
  }

  const numberInput = (value: string, set: (v: string) => void, label: string, max: number, decimal = false) => (
    <label className="flex min-w-0 flex-1 flex-col gap-1.5">
      <span className="text-label-md text-text-secondary">{label}</span>
      <input
        inputMode={decimal ? "decimal" : "numeric"}
        autoComplete="off"
        dir="ltr"
        maxLength={max}
        value={value}
        onChange={(e) => set(e.target.value.replace(decimal ? /[^\d.]/g : /\D/g, ""))}
        className={`${FIELD} text-center font-heading font-bold tabular-nums`}
      />
    </label>
  );

  return (
    <div className="flex w-full flex-col gap-4 lg:max-w-xl">
      <div className="flex min-h-10 items-center justify-between gap-3">
        <span className="text-label-md text-text-muted" dir="ltr">
          {ORDER.indexOf(step) + 1}/{ORDER.length}
        </span>
        <div className="flex gap-1">
          {step !== "consent" && step !== "age" && step !== "dislikes" && (
            <Button variant="ghost" size="sm" onClick={back}>
              חזרה
            </Button>
          )}
          {onCancel && step !== "dislikes" && (
            <Button variant="ghost" size="sm" onClick={onCancel}>
              ביטול
            </Button>
          )}
        </div>
      </div>

      {step === "consent" && (
        <Screen title="תפריט ממה שיש בבית">
          <NutritionConsentText />
          <label className="flex cursor-pointer items-start gap-3 text-body-md">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--color-ember)]" />
            <span>קראתי, ואני מסכים/ה לשמירה ולשימוש בפרטים כמתואר.</span>
          </label>
          <ErrorText>{error}</ErrorText>
          <Button
            size="lg"
            fullWidth
            disabled={!agree || busy}
            onClick={() =>
              void run(async () => {
                await nutritionApi.consent(overview.consentVersion);
                next();
              })
            }
          >
            {busy ? "רגע..." : "אישור והמשך"}
          </Button>
        </Screen>
      )}

      {step === "age" && (
        <Screen title="בני כמה אתם?">
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const n = Number(age);
              if (!n || n > 100) setError("הזינו גיל.");
              else if (n < 18) setStopped("age");
              else next();
            }}
          >
            {numberInput(age, setAge, "גיל", 3)}
            <ErrorText>{error}</ErrorText>
            <Button type="submit" size="lg" fullWidth>
              המשך
            </Button>
          </form>
        </Screen>
      )}

      {step === "declaration" && (
        <Screen title="לפני שממשיכים" hint="לא שואלים איזה מצב, ולא שומרים אותו.">
          <Card className="p-4">
            <p className="text-body-lg">אני מצהיר/ה שכל אלה נכונים לגביי:</p>
            <ul className="mt-2 flex list-disc flex-col gap-1.5 pe-1 ps-5 text-body-md">
              <li>אינני בהריון ואינני מניקה.</li>
              <li>אין לי ולא הייתה לי הפרעת אכילה.</li>
              <li>אין לי סוכרת, מחלת כליות או מצב אחר שדורש תזונה רפואית.</li>
            </ul>
          </Card>
          <Button size="lg" fullWidth onClick={next}>
            כן, הכול נכון
          </Button>
          <Button variant="secondary" fullWidth onClick={() => setStopped("health")}>
            לא, משהו מזה לא נכון
          </Button>
        </Screen>
      )}

      {step === "sex" && (
        <Screen title="מין" hint="משמש רק לחישוב ההוצאה האנרגטית.">
          {(["female", "male"] as const).map((s) => (
            <Choice key={s} on={sex === s} title={s === "female" ? "אישה" : "גבר"} onClick={() => { setSex(s); next(); }} />
          ))}
        </Screen>
      )}

      {step === "body" && (
        <Screen title="גובה ומשקל">
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const h = Number(height);
              const w = Number(weight);
              if (!(h >= 120 && h <= 230) || !(w >= 35 && w <= 250)) setError("גובה בין 120 ל-230 ס״מ ומשקל בין 35 ל-250 ק״ג.");
              else next();
            }}
          >
            <div className="flex gap-3">
              {numberInput(height, setHeight, "גובה (ס״מ)", 3)}
              {numberInput(weight, setWeight, "משקל (ק״ג)", 5, true)}
            </div>
            <ErrorText>{error}</ErrorText>
            <Button type="submit" size="lg" fullWidth>
              המשך
            </Button>
          </form>
        </Screen>
      )}

      {step === "activity" && (
        <Screen title="איך נראה יום רגיל?" hint="בלי האימונים, אותם אנחנו מוסיפים מהתוכנית.">
          {(
            [
              ["mostly_sitting", "בעיקר בישיבה", "משרד, לימודים, נהיגה"],
              ["on_feet", "הרבה על הרגליים", "עמידה והליכה רוב היום"],
              ["physical", "עבודה פיזית", "סחיבה ומאמץ רוב היום"],
            ] as const
          ).map(([id, title, text]) => (
            <Choice key={id} on={activity === id} title={title} text={text} onClick={() => { setActivity(id); next(); }} />
          ))}
        </Screen>
      )}

      {step === "allergies" && (
        <Screen title="יש אלרגיות?" hint="מה שמסמנים כאן לא יוצע אף פעם.">
          <div className="flex flex-wrap gap-2">
            {ALLERGENS.map(([id, label]) => (
              <Pick key={id} on={allergens.includes(id)} onClick={() => setAllergens((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]))}>
                {label}
              </Pick>
            ))}
          </div>
          <Card className="p-4 text-body-md text-text-secondary">{ALLERGY_NOTE}</Card>
          <Button size="lg" fullWidth onClick={next}>
            {allergens.length ? "המשך" : "אין לי אלרגיות"}
          </Button>
        </Screen>
      )}

      {step === "diet" && (
        <Screen title="איך אתם אוכלים?">
          {(
            [
              ["any", "הכול"],
              ["vegetarian", "צמחוני"],
              ["vegan", "טבעוני"],
            ] as const
          ).map(([id, title]) => (
            <Choice key={id} on={diet === id} title={title} onClick={() => setDiet(id)} />
          ))}
          <label className="flex min-h-10 cursor-pointer items-center gap-3 text-body-lg">
            <input type="checkbox" checked={kosher} onChange={(e) => setKosher(e.target.checked)} className="size-5 accent-[var(--color-ember)]" />
            כשר (בלי בשר וחלב באותה ארוחה)
          </label>
          <ErrorText>{error}</ErrorText>
          <Button size="lg" fullWidth disabled={busy} onClick={() => void saveProfile()}>
            {busy ? "שומר…" : "המשך"}
          </Button>
        </Screen>
      )}

      {step === "dislikes" && saved && (
        <Screen title="משהו שאתם לא אוהבים?" hint="לא חובה. אפשר גם לסמן אחר כך מתוך התפריט.">
          <FoodSearch label="חיפוש מזון" onPick={(f) => setDislikes((d) => (d.some((x) => x.id === f.id) ? d : [...d, f]))} />
          {dislikes.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {dislikes.map((f) => (
                <Pick key={f.id} on onClick={() => setDislikes((d) => d.filter((x) => x.id !== f.id))}>
                  {f.name} ✕
                </Pick>
              ))}
            </div>
          )}
          <ErrorText>{error}</ErrorText>
          <Button
            size="lg"
            fullWidth
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await nutritionApi.saveDislikes(dislikes.map((f) => f.id));
                onDone(saved);
              })
            }
          >
            סיום
          </Button>
        </Screen>
      )}
    </div>
  );
}
