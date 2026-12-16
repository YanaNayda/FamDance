// Тестовые данные для админки. Потом заменим на запросы к Supabase —
// типы ниже повторяют таблицы из архитектуры (class_sessions, users, memberships).

export type Hall = 'BY' | 'PT';
export const HALL_NAME: Record<Hall, string> = { BY: 'Бат-Ям', PT: 'Петах-Тиква' };

export type SessionStatus = 'scheduled' | 'cancelled' | 'moved';

export type ClassSession = {
  id: string;
  day: string;
  time: string;
  end?: string;
  title: string; // стиль или «Аренда зала»
  hall: Hall;
  teacher?: string;
  replacedTeacher?: string; // кого заменили
  booked: number;
  capacity: number;
  status: SessionStatus;
  isRental?: boolean;
  rentalNote?: string;
};

export const SESSIONS: ClassSession[] = [
  { id: 's1', day: 'Среда 16', time: '19:00', title: 'Lady Dance', hall: 'PT', teacher: 'Роман', booked: 8, capacity: 12, status: 'scheduled' },
  { id: 's2', day: 'Среда 16', time: '19:00', title: 'High Heels', hall: 'BY', teacher: 'Натали', replacedTeacher: 'Таня', booked: 8, capacity: 12, status: 'scheduled' },
  { id: 's3', day: 'Среда 16', time: '20:00', title: 'High Heels', hall: 'BY', teacher: 'Таня', booked: 6, capacity: 12, status: 'scheduled' },
  { id: 's4', day: 'Среда 16', time: '21:00', end: '22:00', title: 'Аренда зала', hall: 'BY', booked: 0, capacity: 0, status: 'scheduled', isRental: true, rentalNote: 'частный клиент · оплачено' },
  { id: 's5', day: 'Среда 16', time: '21:00', title: 'Girly Hip-Hop', hall: 'PT', teacher: 'Натали', booked: 5, capacity: 12, status: 'scheduled' },
  { id: 's6', day: 'Четверг 17', time: '19:00', title: 'High Heels', hall: 'PT', teacher: 'Таня', booked: 10, capacity: 12, status: 'scheduled' },
  { id: 's7', day: 'Четверг 17', time: '20:00', title: 'Lady Dance', hall: 'BY', teacher: 'Роман', booked: 4, capacity: 12, status: 'scheduled' },
];

export const TEACHERS = ['Таня', 'Натали', 'Роман'];

export type StudentFilter = 'all' | 'expiring' | 'none';

export type Student = {
  id: string;
  name: string;
  phone: string;
  initials: string;
  hall: Hall;
  info: string;
  badge?: { label: string; tone: 'warning' | 'primary' | 'danger' | 'success' };
  expiring?: boolean;
  noMembership?: boolean;
};

export const STUDENTS: Student[] = [
  { id: 'u1', name: 'Майя Леви', phone: '050-111-2233', initials: 'МЛ', hall: 'BY', info: 'HH · 3 зан. · 13 дн.' },
  { id: 'u2', name: 'Анна Кац', phone: '052-444-5566', initials: 'АК', hall: 'PT', info: 'HH · 1 зан. · 2 дн.', badge: { label: 'Истекает', tone: 'warning' }, expiring: true },
  { id: 'u3', name: 'Дана Коэн', phone: '054-777-8899', initials: 'ДК', hall: 'PT', info: 'GH 4 · запрос заморозки', badge: { label: 'Заморозка', tone: 'primary' } },
  { id: 'u4', name: 'Оля Шир', phone: '053-222-3344', initials: 'ОШ', hall: 'BY', info: 'Была 18 дней назад', badge: { label: 'Нет абон.', tone: 'danger' }, noMembership: true },
  { id: 'u5', name: 'Ноа Бен-Давид', phone: '058-555-6677', initials: 'НБ', hall: 'BY', info: 'LD · 6 зан. · бонус 7/8', badge: { label: 'Старый прайс', tone: 'success' } },
  { id: 'u6', name: 'Катя Голд', phone: '050-999-0011', initials: 'КГ', hall: 'PT', info: 'Пробное · чт 21:00', badge: { label: 'Пробное', tone: 'primary' } },
];

export const OVERVIEW = {
  date: 'Среда, 16 декабря',
  revenue: { month: 'ДЕКАБРЬ', total: 24350, BY: 13900, PT: 10450 },
  activeMemberships: 52,
  classesToday: 4,
  bookedToday: 31,
  alerts: [
    { id: 'a1', icon: 'snow', tone: 'primary', text: 'Заморозка — Дана Коэн (справка)', action: 'Проверить' },
    { id: 'a2', icon: 'clock', tone: 'warning', text: '3 абонемента истекают через 3 дня' },
    { id: 'a3', icon: 'alert', tone: 'danger', text: 'Не отмечено: вт 20:00 Girly Hip-Hop' },
    { id: 'a4', icon: 'send', tone: 'success', text: 'Авто-SMS сегодня: 2 ДР · 4 «скучаем»' },
  ] as const,
};
