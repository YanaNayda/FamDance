// Walks through the phase 1 flow in a phone-sized browser and saves screenshots + an HTML gallery.
// Needs: local Supabase running, demo seed, and the web app served on http://localhost:8081.
// Usage: node scripts/preview-screens.mjs   -> docs/preview/index.html
import { chromium, devices } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { localSupabaseEnv } from './local-env.mjs';

const BASE = 'http://localhost:8081';
const OUT = new URL('../docs/preview/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const env = localSupabaseEnv();
const service = createClient(env.url, env.serviceKey, { auth: { persistSession: false } });
const browser = await chromium.launch();
const shots = [];

async function page() {
  const ctx = await browser.newContext({ ...devices['Pixel 7'], locale: 'en-GB', timezoneId: 'Asia/Jerusalem' });
  return ctx.newPage();
}
async function shot(p, file, caption) {
  await p.waitForTimeout(600);
  await p.screenshot({ path: new URL(file, OUT).pathname.replace(/^\/([A-Z]:)/, '$1'), fullPage: false });
  shots.push({ file, caption });
  console.log('saved', file);
}
async function signIn(p, phone, entry) {
  await p.goto(BASE);
  await p.getByTestId(`entry-${entry}`).click();
  await p.getByTestId('phone-input').fill(phone);
  await p.getByTestId('send-code').click();
  await p.getByTestId('code-input').fill('123456');
  await p.getByTestId('verify-code').click();
}

const { data: next } = await service.from('schedule_v').select('id, starts_at, session_date')
  .eq('style_name', 'Heels').eq('hall_name', 'Bat Yam')
  .gt('starts_at', new Date(Date.now() + 3 * 3_600_000).toISOString()).order('starts_at').limit(1).single();
const card = `session-Heels-${next.session_date}`;

// Student: sign in and register
const student = await page();
await student.goto(BASE);
await student.getByTestId('entry-dancer').waitFor();
await shot(student, '01-login.png', 'מסך הכניסה: בחירת פרופיל (רקדנית, מורה או מנהלת) ובחירת שפה');
await signIn(student, '050-000-0005', 'dancer');
await student.getByTestId('first-name').fill('Dana');
await student.getByTestId('last-name').fill('Levi');
await student.getByTestId('email').fill('dana@example.com');
await student.getByTestId('birth-date').fill('1996-04-12');
await shot(student, '02-onboarding.png', 'הרשמה: שם, אימייל ותאריך לידה');
await student.getByTestId('onboarding-next').click();
await student.getByTestId('waiver-checkbox').click();
await shot(student, '03-waiver.png', 'חלון הצהרת האחריות עם תיבת סימון');
await student.getByTestId('waiver-confirm').click();
await student.getByTestId(card).getByTestId('book').click();
await student.getByTestId(card).scrollIntoViewIfNeeded();
await shot(student, '04-no-subscription.png', 'בלי מנוי: ההרשמה חסומה, עם הודעה ברורה');

// Manager: add a subscription
const admin = await page();
await signIn(admin, '050-000-0001', 'admin');
await admin.getByRole('tab', { name: 'Students' }).click();
await admin.getByTestId('student-search').fill('Dana Levi');
await admin.getByTestId('student-Dana Levi').click();
await admin.getByTestId('sub-plan-8 lessons (new) · ₪600').click();
await admin.getByTestId('sub-style-Heels').click();
await admin.getByTestId('sub-hall-Bat Yam').click();
await admin.getByTestId('sub-add').click();
await admin.getByText('Subscription added').waitFor();
await admin.getByText('8 lessons left').scrollIntoViewIfNeeded();
await shot(admin, '05-admin-add-subscription.png', 'מנהלת: הוספת מנוי ידנית (תשלום במזומן / Bit)');

// Student: book and see profile
await student.reload();
await student.getByTestId(card).getByTestId('book').click();
await student.getByText('Booked! See you in class.').waitFor();
await student.getByTestId(card).scrollIntoViewIfNeeded();
await shot(student, '06-booked.png', 'נרשמה לשיעור: עם תאריך הביטול החינמי');
await student.getByRole('tab', { name: 'My profile' }).click();
await student.getByTestId('lessons-left').waitFor();
await shot(student, '07-profile.png', 'פרופיל: 7 שיעורים נותרו, ותוקף מתאריך השיעור הראשון');
await student.getByTestId('lang-Русский').click();
await student.getByText('Осталось занятий: 7').waitFor();
await shot(student, '08-profile-ru.png', 'אותו פרופיל ברוסית');
await student.getByTestId('lang-English').click();
await student.getByRole('tab', { name: 'Studio' }).click();
await shot(student, '09-info.png', 'מידע על הסטודיו: אולמות, מורים וחוקים');

// Teacher: on the day of the class, mark attendance
const after = new Date(new Date(next.starts_at).getTime() + 75 * 60_000);
await service.from('app_clock').update({ fake_now: after.toISOString() }).eq('id', true);
try {
  const teacher = await page();
  await teacher.clock.setFixedTime(after);
  await signIn(teacher, '050-000-0002', 'teacher');
  await teacher.getByTestId(`roster-link-Heels-${next.session_date}`).waitFor();
  await shot(teacher, '10-teacher-classes.png', 'מורה: השיעורים שלי, עם מספר הנרשמות');
  await teacher.getByTestId(`roster-link-Heels-${next.session_date}`).click();
  await teacher.getByTestId('roster-Dana Levi').getByTestId('mark-attended').click();
  await teacher.getByText('✓ Came').waitFor();
  await shot(teacher, '11-teacher-roster.png', 'מורה: רשימת הנרשמות וסימון נוכחות, עם יתרה ותוקף');
} finally {
  await service.from('app_clock').update({ fake_now: null }).eq('id', true);
}

// Manager: schedule
await admin.getByRole('tab', { name: 'Schedule' }).click();
await shot(admin, '12-admin-schedule.png', 'מנהלת: שיעורים שבועיים והוספת שיעור');
await admin.getByTestId('cancel-class').first().scrollIntoViewIfNeeded();
await shot(admin, '13-admin-upcoming.png', 'מנהלת: השבועיים הקרובים, וביטול שיעור (מחזיר שיעור ומוסיף 7 ימים)');

await browser.close();

const cards = shots.map((s, i) => `
  <figure><img src="${s.file}" alt="${s.caption}" loading="lazy"><figcaption><b>${i + 1}.</b> ${s.caption}</figcaption></figure>`).join('');
writeFileSync(new URL('index.html', OUT), `<!DOCTYPE html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>FAM dance studio: תצוגה מקדימה, שלב 1</title>
<style>
  body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Arial,sans-serif;background:#dad2dc;color:#2A0E31}
  header{background:#381240;color:#fff;padding:28px 24px}
  h1{margin:0;font-weight:400;letter-spacing:.04em} header p{margin:.4em 0 0;color:#dad2dc}
  main{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:24px;padding:24px;max-width:1400px;margin:auto}
  figure{margin:0;background:#F6F3F7;border-radius:14px;padding:12px;box-shadow:0 1px 3px rgba(56,18,64,.15)}
  img{width:100%;border-radius:10px;border:1px solid #A8A2BB;display:block}
  figcaption{margin-top:10px;line-height:1.5}
</style></head><body>
<header><h1>FAM dance studio · שלב 1</h1><p>מנהלת מוסיפה מנוי ← תלמידה נרשמת לשיעור ← מורה מסמנת נוכחות. צולם מהאפליקציה שרצה מקומית.</p></header>
<main>${cards}
</main></body></html>`);
console.log('Gallery: docs/preview/index.html');
