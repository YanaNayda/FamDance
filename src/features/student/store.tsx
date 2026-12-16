// Записи ученицы. Пока в памяти (демо): после перезапуска приложения сбрасываются.
// TODO: заменить на запросы к Supabase (bookings, memberships) — проверять правила должен сервер.
import { createContext, useContext, useState, type ReactNode } from 'react';

import { DEFAULT_RULES } from '@/constants/studio-rules';
import { CLASSES, MY_BOOKINGS, MY_SUBSCRIPTIONS } from '@/features/classes/demo-data';
import { addDays, canBook, type Subscription } from '@/features/classes/rules';

type Purchase = { styleId: string; hallId: string; lessons: 4 | 8 };
type Ctx = {
  bookings: string[];
  subscriptions: Subscription[];
  book: (classId: string) => void;
  buy: (p: Purchase) => void;
};

// Списать занятие; новый абонемент при этом стартует: первое занятие, но не позже «покупка + 7 дней»
function spendLesson(m: Subscription, classAt: Date): Subscription {
  if (m.activatedAt) return { ...m, lessonsLeft: m.lessonsLeft - 1 };
  const latest = addDays(m.purchasedAt, DEFAULT_RULES.activationMaxDays);
  const start = classAt < latest ? classAt : latest;
  return { ...m, lessonsLeft: m.lessonsLeft - 1, status: 'active', activatedAt: start, expiresAt: addDays(start, DEFAULT_RULES.membershipDays) };
}

const StudentContext = createContext<Ctx | null>(null);

export function StudentProvider({ children }: { children: ReactNode }) {
  const [bookings, setBookings] = useState(MY_BOOKINGS);
  const [subscriptions, setSubscriptions] = useState(MY_SUBSCRIPTIONS);

  const book = (classId: string) => {
    const c = CLASSES.find((x) => x.id === classId);
    if (!c || bookings.includes(classId)) return;
    const check = canBook(c, subscriptions, new Date());
    if (!check.ok) return;
    setBookings([...bookings, classId]);
    setSubscriptions(subscriptions.map((m) => (m.id === check.subscriptionId ? spendLesson(m, c.startsAt) : m)));
  };

  // Макет покупки: абонемент появляется сразу, деньги не списываются
  const buy = ({ styleId, hallId, lessons }: Purchase) =>
    setSubscriptions((all) => [
      ...all,
      {
        id: `new-${all.length}`, styleId, hallId, lessonsTotal: lessons, lessonsLeft: lessons, status: 'pending_activation',
        purchasedAt: new Date(), activatedAt: null, expiresAt: null,
      },
    ]);

  return <StudentContext.Provider value={{ bookings, subscriptions, book, buy }}>{children}</StudentContext.Provider>;
}

export function useStudent() {
  const ctx = useContext(StudentContext);
  if (!ctx) throw new Error('useStudent must be used inside <StudentProvider>');
  return ctx;
}
