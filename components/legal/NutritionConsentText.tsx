/** What the customer agrees to before the nutrition screens store anything about their body. */
export default function NutritionConsentText() {
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-surface-raised p-4 text-body-md">
      <p>כאן תקבלו הצעות כלליות לתפריט ממה שיש לכם בבית. זה לא ייעוץ תזונתי ולא ייעוץ רפואי, וההצעות עלולות לטעות.</p>
      <p>כדי לחשב אותן נשמור: מין, גיל, גובה, משקל, רמת פעילות, אלרגיות, אופן אכילה, מה יש בבית, מה אתם לא אוהבים והתפריטים שקיבלתם. אלה פרטים רגישים, ומשמשים רק לתכונה הזו.</p>
      <p>להרכבת המנות נשלחים ל-Google (Gemini) רק שמות מצרכים, מספר הארוחות, כשרות ומטרה כללית. לא שם, לא מייל, לא גיל, לא משקל ולא ההצהרה הרפואית.</p>
      <p>ההסכמה לא חובה, ובלעדיה שאר האפליקציה עובדת כרגיל. הפרטים נמחקים יחד עם החשבון.</p>
    </div>
  );
}
