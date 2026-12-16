// Тестовые данные для админки. Потом заменим на запросы к Supabase —
// типы повторяют таблицы из архитектуры (halls, styles, class_templates, class_sessions, users, memberships).
import type { Localized } from '@/i18n';

const L = (en: string, ru: string, he: string): Localized => ({ en, ru, he });

// ── Бизнесы: у двух владелиц свой עוסק מורשה, каждый зал привязан к одному бизнесу
export type Business = { id: string; name: string };
export const BUSINESSES: Business[] = [
  { id: 'b1', name: 'Бизнес 1' },
  { id: 'b2', name: 'Бизнес 2' },
];

// ── Залы (админ добавляет новые в «Настройках»)
export type HallId = string;
export type Hall = { id: HallId; name: Localized; business: string; color: string; telegramChatId?: string };
export const HALLS: Hall[] = [
  { id: 'BY', name: L('Bat Yam', 'Бат-Ям', 'בת ים'), business: 'b1', color: '#E07ACF' },
  { id: 'PT', name: L('Petah Tikva', 'Петах-Тиква', 'פתח תקווה'), business: 'b2', color: '#8E9BEA' },
];
export const HALL_COLORS = ['#E07ACF', '#8E9BEA', '#5BBFA3', '#E3A35B', '#9B7AE0'];

// ── Стили (новые появляются постоянно)
export const STYLES = ['High Heels', 'Lady Dance', 'Girly Hip-Hop', 'Stretching'];

// ── Преподаватели (users с role = teacher)
export type TeacherId = string;
export type Teacher = { id: TeacherId; name: string; phone: string; email: string; styles: string; photoUri?: string };
export const TEACHERS: Teacher[] = [
  { id: 'tanya', name: 'Tanya', phone: '050-200-1001', email: 'tanya@famdance.co.il', styles: 'High Heels, Stretching' },
  { id: 'vicky', name: 'Vicky', phone: '054-200-1003', email: 'vicky@famdance.co.il', styles: 'Lady Dance, High Heels' },
  { id: 'natali', name: 'Natali', phone: '052-200-1002', email: 'natali@famdance.co.il', styles: 'Girly Hip-Hop' },
  { id: 'valery', name: 'Valery', phone: '053-200-1004', email: 'valery@famdance.co.il', styles: 'High Heels, Stretching' },
];

// Фото преподавателей из приложения (по имени). Если админ загрузил своё фото — показывается оно.
export const TEACHER_PHOTOS: Record<string, number> = {
  tanya: require('@/assets/images/teachers/tanya.jpg'),
  vicky: require('@/assets/images/teachers/vicky.jpg'),
  natali: require('@/assets/images/teachers/natali.jpg'),
  valery: require('@/assets/images/teachers/valery.jpg'),
};

export type DayKey = 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri';

// ── Шаблон недели (class_templates): обычное расписание, повторяется каждую неделю
export type TemplateClass = { id: string; day: DayKey; time: string; style: string; hall: HallId; teacher: TeacherId; capacity: number };
export const TEMPLATE: TemplateClass[] = [
  { id: 't1', day: 'sun', time: '19:00', style: 'High Heels', hall: 'BY', teacher: 'tanya', capacity: 12 },
  { id: 't2', day: 'sun', time: '20:00', style: 'Lady Dance', hall: 'PT', teacher: 'vicky', capacity: 12 },
  { id: 't3', day: 'mon', time: '19:00', style: 'Girly Hip-Hop', hall: 'PT', teacher: 'natali', capacity: 12 },
  { id: 't4', day: 'mon', time: '20:00', style: 'High Heels', hall: 'BY', teacher: 'tanya', capacity: 12 },
  { id: 't5', day: 'tue', time: '19:00', style: 'Lady Dance', hall: 'BY', teacher: 'vicky', capacity: 12 },
  { id: 't6', day: 'tue', time: '20:00', style: 'Girly Hip-Hop', hall: 'PT', teacher: 'natali', capacity: 12 },
  { id: 't7', day: 'wed', time: '19:00', style: 'Lady Dance', hall: 'PT', teacher: 'vicky', capacity: 12 },
  { id: 't8', day: 'wed', time: '19:00', style: 'High Heels', hall: 'BY', teacher: 'tanya', capacity: 12 },
  { id: 't9', day: 'wed', time: '20:00', style: 'High Heels', hall: 'BY', teacher: 'tanya', capacity: 12 },
  { id: 't10', day: 'wed', time: '21:00', style: 'Girly Hip-Hop', hall: 'PT', teacher: 'natali', capacity: 12 },
  { id: 't11', day: 'thu', time: '19:00', style: 'High Heels', hall: 'PT', teacher: 'tanya', capacity: 12 },
  { id: 't12', day: 'thu', time: '20:00', style: 'Lady Dance', hall: 'BY', teacher: 'vicky', capacity: 12 },
  { id: 't13', day: 'fri', time: '10:00', style: 'Stretching', hall: 'BY', teacher: 'valery', capacity: 10 },
];

// ── Эта неделя (class_sessions): конкретные даты, с заменами и отменами
export type SessionStatus = 'scheduled' | 'cancelled' | 'moved';
export type ClassSession = {
  id: string;
  day: DayKey;
  date: number;
  time: string;
  style: string;
  hall: HallId;
  teacher?: TeacherId;
  replacedTeacher?: TeacherId;
  booked: number;
  capacity: number;
  status: SessionStatus;
};
export const SESSIONS: ClassSession[] = [
  { id: 's1', day: 'wed', date: 16, time: '19:00', style: 'Lady Dance', hall: 'PT', teacher: 'vicky', booked: 8, capacity: 12, status: 'scheduled' },
  { id: 's2', day: 'wed', date: 16, time: '19:00', style: 'High Heels', hall: 'BY', teacher: 'valery', replacedTeacher: 'tanya', booked: 8, capacity: 12, status: 'scheduled' },
  { id: 's3', day: 'wed', date: 16, time: '20:00', style: 'High Heels', hall: 'BY', teacher: 'tanya', booked: 6, capacity: 12, status: 'scheduled' },
  { id: 's5', day: 'wed', date: 16, time: '21:00', style: 'Girly Hip-Hop', hall: 'PT', teacher: 'natali', booked: 5, capacity: 12, status: 'scheduled' },
  { id: 's6', day: 'thu', date: 17, time: '19:00', style: 'High Heels', hall: 'PT', teacher: 'tanya', booked: 10, capacity: 12, status: 'scheduled' },
  { id: 's7', day: 'thu', date: 17, time: '20:00', style: 'Lady Dance', hall: 'BY', teacher: 'vicky', booked: 4, capacity: 12, status: 'scheduled' },
  { id: 's8', day: 'fri', date: 18, time: '10:00', style: 'Stretching', hall: 'BY', teacher: 'valery', booked: 7, capacity: 10, status: 'scheduled' },
];

// ── Ученицы и их абонементы (memberships)
export type Membership = { id: string; style: string; hall: HallId; plan: 4 | 8; lessonsLeft: number; daysLeft: number; frozenDays?: number };
export type Student = {
  id: string;
  name: Localized;
  phone: string;
  initials: string;
  hall: HallId;
  veteran: boolean; // старый прайс — отмечает админ вручную
  memberships: Membership[];
  trialBooked?: boolean;
  usedTrial?: boolean;
  freezeRequest?: { id?: string; membershipId?: string; days: number; reason: 'medical' | 'flight' };
  lastVisitDays?: number;
};

export const STUDENTS: Student[] = [
  { id: 'u1', name: L('Maya Levi', 'Майя Леви', 'מאיה לוי'), phone: '050-111-2233', initials: 'ML', hall: 'BY', veteran: true, memberships: [{ id: 'm1', style: 'High Heels', hall: 'BY', plan: 8, lessonsLeft: 3, daysLeft: 13 }] },
  { id: 'u2', name: L('Anna Katz', 'Анна Кац', 'אנה כץ'), phone: '052-444-5566', initials: 'AK', hall: 'PT', veteran: false, memberships: [{ id: 'm2', style: 'High Heels', hall: 'PT', plan: 8, lessonsLeft: 1, daysLeft: 2 }] },
  { id: 'u3', name: L('Dana Cohen', 'Дана Коэн', 'דנה כהן'), phone: '054-777-8899', initials: 'DC', hall: 'PT', veteran: false, memberships: [{ id: 'm3', style: 'Girly Hip-Hop', hall: 'PT', plan: 4, lessonsLeft: 3, daysLeft: 20 }], freezeRequest: { days: 14, reason: 'medical' } },
  { id: 'u4', name: L('Olya Shir', 'Оля Шир', 'אוליה שיר'), phone: '053-222-3344', initials: 'OS', hall: 'BY', veteran: true, memberships: [], usedTrial: true, lastVisitDays: 18 },
  { id: 'u5', name: L('Noa Ben-David', 'Ноа Бен-Давид', 'נועה בן דוד'), phone: '058-555-6677', initials: 'NB', hall: 'BY', veteran: true, memberships: [{ id: 'm5', style: 'Lady Dance', hall: 'BY', plan: 8, lessonsLeft: 6, daysLeft: 22 }] },
  { id: 'u6', name: L('Kate Gold', 'Катя Голд', 'קייט גולד'), phone: '050-999-0011', initials: 'KG', hall: 'PT', veteran: false, memberships: [], trialBooked: true },
  { id: 'u7', name: L('Lior Azulay', 'Лиор Азулай', 'ליאור אזולאי'), phone: '052-121-3434', initials: 'LA', hall: 'BY', veteran: false, memberships: [{ id: 'm7', style: 'Lady Dance', hall: 'BY', plan: 4, lessonsLeft: 2, daysLeft: 3 }] },
  { id: 'u8', name: L('Shira Mor', 'Шира Мор', 'שירה מור'), phone: '054-565-7878', initials: 'SM', hall: 'PT', veteran: false, memberships: [{ id: 'm8', style: 'Girly Hip-Hop', hall: 'PT', plan: 8, lessonsLeft: 1, daysLeft: 3 }] },
];

// Производные признаки ученицы (их считает приложение, а не хранит)
export const activeMembership = (s: Student) => s.memberships.find((m) => m.lessonsLeft > 0 && m.daysLeft > 0);
export const isExpiring = (s: Student) => {
  const m = activeMembership(s);
  return !!m && !m.frozenDays && (m.daysLeft <= 3 || m.lessonsLeft <= 1);
};
export const hasNoMembership = (s: Student) => !activeMembership(s) && !s.trialBooked;

// ── «Требует внимания»
export const FREEZE_STUDENT_ID = 'u3';
export const UNMARKED_CLASS = { label: 'Girly Hip-Hop · 20:00', studentIds: ['u1', 'u5', 'u6', 'u8', 'u4'] };

export const OVERVIEW = { classesToday: 4, bookedToday: 31 };

// ── Выручка за месяц по залам (A07): у каждого зала свой бизнес
export const REVENUE_BY_HALL: Record<HallId, number> = { BY: 13900, PT: 10450 };

// ── Посещаемость (A07)
export type Period = 'week' | 'month';
export const ATTENDANCE: Record<Period, {
  rate: number;
  visits: number;
  noShows: number;
  byClass: { style: string; hall: HallId; time: string; rate: number }[];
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
    byTeacher: [{ teacher: 'tanya', lessons: 5 }, { teacher: 'vicky', lessons: 4 }, { teacher: 'natali', lessons: 3 }, { teacher: 'valery', lessons: 2 }],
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
    byTeacher: [{ teacher: 'tanya', lessons: 21 }, { teacher: 'vicky', lessons: 16 }, { teacher: 'natali', lessons: 13 }, { teacher: 'valery', lessons: 8 }],
  },
};
export const ATTENDANCE_TREND = [72, 78, 81, 84]; // % по последним 4 неделям
