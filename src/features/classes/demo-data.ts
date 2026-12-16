// Тестовые данные для экранов ученицы и преподавателя (даты — относительно сегодняшнего дня).
// Занятия строятся из того же шаблона недели, что и в админке. Потом заменим на запросы к Supabase.
import { HALLS, STUDENTS, TEACHERS, TEMPLATE, type DayKey } from '@/features/admin/mock-data';

import { addDays, hoursBetween, type BookableClass, type StyleHistoryItem, type Subscription } from './rules';

export type DemoClass = BookableClass & { teacherId: string; durationMin: number };

const DAYS: DayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri']; // индекс = Date.getDay(), в субботу занятий нет
const now = new Date();

// Прошлый, текущий и следующий месяц
function buildClasses(): DemoClass[] {
  const list: DemoClass[] = [];
  const end = new Date(now.getFullYear(), now.getMonth() + 2, 1);
  for (let d = new Date(now.getFullYear(), now.getMonth() - 1, 1); d < end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    TEMPLATE.forEach((tpl, i) => {
      if (tpl.day !== DAYS[d.getDay()]) return;
      const [h, m] = tpl.time.split(':').map(Number);
      list.push({
        id: `${tpl.id}-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`,
        styleId: tpl.style,
        hallId: tpl.hall,
        teacherId: tpl.teacher,
        startsAt: new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m),
        durationMin: 60,
        capacity: tpl.capacity,
        bookedCount: 3 + ((d.getDate() * 5 + i * 3) % 6), // 3…8, всегда одинаково для той же даты
        status: 'scheduled',
      });
    });
  }
  return list.sort((a, b) => +a.startsAt - +b.startsAt);
}
export const CLASSES = buildClasses();

// Кто «вошёл», пока нет общего входа
export const DEMO_STUDENT = STUDENTS.find((x) => x.id === 'u1')!;
export const DEMO_TEACHER = TEACHERS.find((x) => x.id === 'natali')!;

export const MY_SUBSCRIPTIONS: Subscription[] = [
  {
    id: 'm1', styleId: 'High Heels', hallId: 'BY', lessonsTotal: 8, lessonsLeft: 3, status: 'active',
    purchasedAt: addDays(now, -20), activatedAt: addDays(now, -18), expiresAt: addDays(now, 13),
  },
  {
    id: 'm2', styleId: 'Girly Hip-Hop', hallId: 'PT', lessonsTotal: 4, lessonsLeft: 2, status: 'active',
    purchasedAt: addDays(now, -10), activatedAt: addDays(now, -9), expiresAt: addDays(now, 22),
  },
];

// Записи сходятся с балансом: High Heels 8 − (4 прошли + 1 впереди) = 3, Girly Hip-Hop 4 − 2 = 2
const past = (styleId: string, hallId: string, n: number) =>
  CLASSES.filter((c) => c.styleId === styleId && c.hallId === hallId && c.startsAt < now).slice(-n);
const pastHeels = past('High Heels', 'BY', 4);
const nextHeels = CLASSES.find((c) => c.styleId === 'High Heels' && c.hallId === 'BY' && hoursBetween(now, c.startsAt) > 24);
export const MY_BOOKINGS = [...pastHeels, ...past('Girly Hip-Hop', 'PT', 2), ...(nextHeels ? [nextHeels] : [])].map((c) => c.id);
export const HEELS_HISTORY: StyleHistoryItem[] = pastHeels.map((c) => ({
  startsAt: c.startsAt,
  bookingStatus: 'booked',
  attendance: 'attended',
}));

// Для примера: одно ближайшее занятие отменено и одно заполнено
const others = CLASSES.filter((c) => c.startsAt > now && c.teacherId !== DEMO_TEACHER.id && c.id !== nextHeels?.id);
if (others[2]) Object.assign(others[2], { status: 'cancelled', bookedCount: 0 });
if (others[4]) others[4].bookedCount = others[4].capacity;

export const hallById = (id: string) => HALLS.find((h) => h.id === id)!;
export const teacherName = (id: string) => TEACHERS.find((x) => x.id === id)?.name ?? '';
export const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
