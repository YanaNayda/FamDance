// Записи ученицы. Пока в памяти (демо): после перезапуска приложения сбрасываются.
// TODO: заменить на запросы к Supabase (bookings, memberships) — проверять правила должен сервер.
import { createContext, useContext, useState, type ReactNode } from 'react';

import { CLASSES, MY_BOOKINGS, MY_SUBSCRIPTIONS } from '@/features/classes/demo-data';
import { canBook, type Subscription } from '@/features/classes/rules';

type Ctx = { bookings: string[]; subscriptions: Subscription[]; book: (classId: string) => void };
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
    setSubscriptions(subscriptions.map((m) => (m.id === check.subscriptionId ? { ...m, lessonsLeft: m.lessonsLeft - 1 } : m)));
  };

  return <StudentContext.Provider value={{ bookings, subscriptions, book }}>{children}</StudentContext.Provider>;
}

export function useStudent() {
  const ctx = useContext(StudentContext);
  if (!ctx) throw new Error('useStudent must be used inside <StudentProvider>');
  return ctx;
}
