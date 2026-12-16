// Тестовые данные для админки. Потом заменим на запросы к Supabase —
// типы повторяют таблицы из архитектуры (class_templates, class_sessions, users, bookings).
import type { Localized } from '@/i18n';
import type { TKey } from '@/i18n/translations';

export type Hall = 'BY' | 'PT';
export type DayKey = 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri';

const L = (en: string, ru: string, he: string): Localized => ({ en, ru, he });

// Преподаватели (users с role = teacher). Админ добавляет, меняет и удаляет их на экране «Преподаватели».
export type TeacherId = string;
export type Teacher = { id: TeacherId; name: string; phone: string; email: string; styles: string; photoUri?: string };

export const TEACHERS: Teacher[] = [
  { id: 'tanya', name: 'Tanya', phone: '050-200-1001', email: 'tanya@famdance.co.il', styles: 'High Heels' },
  { id: 'natali', name: 'Natali', phone: '052-200-1002', email: 'natali@famdance.co.il', styles: 'Girly Hip-Hop, High Heels, Stretching' },
  { id: 'roman', name: 'Roman', phone: '054-200-1003', email: 'roman@famdance.co.il', styles: 'Lady Dance' },
];

// ── Шаблон недели (class_templates): обычное расписание, повторяется каждую неделю
export type TemplateClass = { id: string; day: DayKey; time: string; style: string; hall: Hall; teacher: TeacherId; capacity: number };

export const TEMPLATE: TemplateClass[] = [
  { id: 't1', day: 'sun', time: '19:00', style: 'High Heels', hall: 'BY', teacher: 'tanya', capacity: 12 },
  { id: 't2', day: 'sun', time: '20:00', style: 'Lady Dance', hall: 'PT', teacher: 'roman', capacity: 12 },
  { id: 't3', day: 'mon', time: '19:00', style: 'Girly Hip-Hop', hall: 'PT', teacher: 'natali', capacity: 12 },
  { id: 't4', day: 'mon', time: '20:00', style: 'High Heels', hall: 'BY', teacher: 'tanya', capacity: 12 },
  { id: 't5', day: 'tue', time: '19:00', style: 'Lady Dance', hall: 'BY', teacher: 'roman', capacity: 12 },
  { id: 't6', day: 'tue', time: '20:00', style: 'Girly Hip-Hop', hall: 'PT', teacher: 'natali', capacity: 12 },
  { id: 't7', day: 'wed', time: '19:00', style: 'Lady Dance', hall: 'PT', teacher: 'roman', capacity: 12 },
  { id: 't8', day: 'wed', time: '19:00', style: 'High Heels', hall: 'BY', teacher: 'tanya', capacity: 12 },
  { id: 't9', day: 'wed', time: '20:00', style: 'High Heels', hall: 'BY', teacher: 'tanya', capacity: 12 },
  { id: 't10', day: 'wed', time: '21:00', style: 'Girly Hip-Hop', hall: 'PT', teacher: 'natali', capacity: 12 },
  { id: 't11', day: 'thu', time: '19:00', style: 'High Heels', hall: 'PT', teacher: 'tanya', capacity: 12 },
  { id: 't12', day: 'thu', time: '20:00', style: 'Lady Dance', hall: 'BY', teacher: 'roman', capacity: 12 },
  { id: 't13', day: 'fri', time: '10:00', style: 'Stretching', hall: 'BY', teacher: 'natali', capacity: 10 },
];

// ── Эта неделя (class_sessions): конкретные даты, с заменами/отменами/арендой
export type SessionStatus = 'scheduled' | 'cancelled' | 'moved';
export type ClassSession = {
  id: string;
  day: DayKey;
  date: number;
  time: string;
  end?: string;
  style: string;
  hall: Hall;
  teacher?: TeacherId;
  replacedTeacher?: TeacherId;
  booked: number;
  capacity: number;
  status: SessionStatus;
  isRental?: boolean;
};

export const SESSIONS: ClassSession[] = [
  { id: 's1', day: 'wed', date: 16, time: '19:00', style: 'Lady Dance', hall: 'PT', teacher: 'roman', booked: 8, capacity: 12, status: 'scheduled' },
  { id: 's2', day: 'wed', date: 16, time: '19:00', style: 'High Heels', hall: 'BY', teacher: 'natali', replacedTeacher: 'tanya', booked: 8, capacity: 12, status: 'scheduled' },
  { id: 's3', day: 'wed', date: 16, time: '20:00', style: 'High Heels', hall: 'BY', teacher: 'tanya', booked: 6, capacity: 12, status: 'scheduled' },
  { id: 's4', day: 'wed', date: 16, time: '21:00', end: '22:00', style: '', hall: 'BY', booked: 0, capacity: 0, status: 'scheduled', isRental: true },
  { id: 's5', day: 'wed', date: 16, time: '21:00', style: 'Girly Hip-Hop', hall: 'PT', teacher: 'natali', booked: 5, capacity: 12, status: 'scheduled' },
  { id: 's6', day: 'thu', date: 17, time: '19:00', style: 'High Heels', hall: 'PT', teacher: 'tanya', booked: 10, capacity: 12, status: 'scheduled' },
  { id: 's7', day: 'thu', date: 17, time: '20:00', style: 'Lady Dance', hall: 'BY', teacher: 'roman', booked: 4, capacity: 12, status: 'scheduled' },
  { id: 's8', day: 'fri', date: 18, time: '10:00', style: 'Stretching', hall: 'BY', teacher: 'natali', booked: 7, capacity: 10, status: 'scheduled' },
];

// ── Ученицы
export type Badge = { key: TKey; tone: 'warning' | 'primary' | 'danger' | 'success' };
export type Student = {
  id: string;
  name: Localized;
  phone: string;
  initials: string;
  hall: Hall;
  info: Localized;
  badge?: Badge;
  expiring?: boolean;
  noMembership?: boolean;
};

export const STUDENTS: Student[] = [
  { id: 'u1', name: L('Maya Levi', 'Майя Леви', 'מאיה לוי'), phone: '050-111-2233', initials: 'ML', hall: 'BY', info: L('HH · 3 left · 13 days', 'HH · 3 зан. · 13 дн.', 'HH · 3 שיעורים · 13 ימים') },
  { id: 'u2', name: L('Anna Katz', 'Анна Кац', 'אנה כץ'), phone: '052-444-5566', initials: 'AK', hall: 'PT', info: L('HH · 1 left · 2 days', 'HH · 1 зан. · 2 дн.', 'HH · שיעור 1 · 2 ימים'), badge: { key: 'badge.expiring', tone: 'warning' }, expiring: true },
  { id: 'u3', name: L('Dana Cohen', 'Дана Коэн', 'דנה כהן'), phone: '054-777-8899', initials: 'DC', hall: 'PT', info: L('GH 4 · freeze requested', 'GH 4 · запрос заморозки', 'GH 4 · בקשת הקפאה'), badge: { key: 'badge.freeze', tone: 'primary' } },
  { id: 'u4', name: L('Olya Shir', 'Оля Шир', 'אוליה שיר'), phone: '053-222-3344', initials: 'OS', hall: 'BY', info: L('Last visit 18 days ago', 'Была 18 дней назад', 'ביקור אחרון לפני 18 ימים'), badge: { key: 'badge.noPlan', tone: 'danger' }, noMembership: true },
  { id: 'u5', name: L('Noa Ben-David', 'Ноа Бен-Давид', 'נועה בן דוד'), phone: '058-555-6677', initials: 'NB', hall: 'BY', info: L('LD · 6 left · bonus 7/8', 'LD · 6 зан. · бонус 7/8', 'LD · 6 שיעורים · בונוס 7/8'), badge: { key: 'badge.veteran', tone: 'success' } },
  { id: 'u6', name: L('Kate Gold', 'Катя Голд', 'קייט גולד'), phone: '050-999-0011', initials: 'KG', hall: 'PT', info: L('Trial booked · Thu 21:00', 'Пробное · чт 21:00', 'ניסיון · ה׳ 21:00'), badge: { key: 'badge.trial', tone: 'primary' } },
  { id: 'u7', name: L('Lior Azulay', 'Лиор Азулай', 'ליאור אזולאי'), phone: '052-121-3434', initials: 'LA', hall: 'BY', info: L('LD · 2 left · 3 days', 'LD · 2 зан. · 3 дн.', 'LD · 2 שיעורים · 3 ימים'), badge: { key: 'badge.expiring', tone: 'warning' }, expiring: true },
  { id: 'u8', name: L('Shira Mor', 'Шира Мор', 'שירה מור'), phone: '054-565-7878', initials: 'SM', hall: 'PT', info: L('GH · 1 left · 3 days', 'GH · 1 зан. · 3 дн.', 'GH · שיעור 1 · 3 ימים'), badge: { key: 'badge.expiring', tone: 'warning' }, expiring: true },
];

// ── «Требует внимания»
export const FREEZE_STUDENT_ID = 'u3';

// Неотмеченное занятие: вт 20:00 Girly Hip-Hop — кто был записан
export const UNMARKED_CLASS = { label: 'Girly Hip-Hop · 20:00', studentIds: ['u1', 'u5', 'u6', 'u8', 'u4'] };

// Авто-SMS на сегодня
export const SMS_TODAY: { studentId: string; kind: 'birthday' | 'miss' }[] = [
  { studentId: 'u5', kind: 'birthday' },
  { studentId: 'u7', kind: 'birthday' },
  { studentId: 'u4', kind: 'miss' },
  { studentId: 'u2', kind: 'miss' },
  { studentId: 'u6', kind: 'miss' },
  { studentId: 'u8', kind: 'miss' },
];

export const OVERVIEW = {
  revenue: { total: 24350, BY: 13900, PT: 10450 },
  activeMemberships: 52,
  classesToday: 4,
  bookedToday: 31,
};

// ── Посещаемость (A07)
export type Period = 'week' | 'month';
export const ATTENDANCE: Record<Period, {
  rate: number;
  visits: number;
  noShows: number;
  byClass: { style: string; hall: Hall; time: string; rate: number }[];
  byTeacher: { teacher: TeacherId; lessons: number }[];
}> = {
  week: {
    rate: 84, visits: 46, noShows: 5,
    byClass: [
      { style: 'High Heels', hall: 'PT', time: '19:00', rate: 92 },
      { style: 'High Heels', hall: 'BY', time: '19:00', rate: 88 },
      { style: 'Lady Dance', hall: 'PT', time: '19:00', rate: 81 },
      { style: 'Girly Hip-Hop', hall: 'PT', time: '21:00', rate: 74 },
      { style: 'Lady Dance', hall: 'BY', time: '20:00', rate: 58 },
    ],
    byTeacher: [{ teacher: 'tanya', lessons: 5 }, { teacher: 'natali', lessons: 4 }, { teacher: 'roman', lessons: 4 }],
  },
  month: {
    rate: 79, visits: 196, noShows: 27,
    byClass: [
      { style: 'High Heels', hall: 'PT', time: '19:00', rate: 89 },
      { style: 'High Heels', hall: 'BY', time: '19:00', rate: 85 },
      { style: 'Lady Dance', hall: 'PT', time: '19:00', rate: 77 },
      { style: 'Girly Hip-Hop', hall: 'PT', time: '21:00', rate: 71 },
      { style: 'Lady Dance', hall: 'BY', time: '20:00', rate: 55 },
    ],
    byTeacher: [{ teacher: 'tanya', lessons: 21 }, { teacher: 'natali', lessons: 17 }, { teacher: 'roman', lessons: 16 }],
  },
};
export const ATTENDANCE_TREND = [72, 78, 81, 84]; // % по последним 4 неделям
