// Отметки посещаемости преподавателя. Пока в памяти (демо): после перезапуска приложения сбрасываются.
// TODO: сохранять в Supabase (bookings.status: attended / missed).
import { createContext, useContext, useState, type ReactNode } from 'react';

import type { Attendance } from '@/features/classes/rules';

export type Marks = Record<string, Attendance>; // id ученицы → отметка
type Ctx = { marks: Record<string, Marks>; saveMarks: (classId: string, marks: Marks) => void };
const TeacherContext = createContext<Ctx | null>(null);

export function TeacherProvider({ children }: { children: ReactNode }) {
  const [marks, setMarks] = useState<Record<string, Marks>>({});
  const saveMarks = (classId: string, m: Marks) => setMarks((all) => ({ ...all, [classId]: m }));
  return <TeacherContext.Provider value={{ marks, saveMarks }}>{children}</TeacherContext.Provider>;
}

export function useTeacher() {
  const ctx = useContext(TeacherContext);
  if (!ctx) throw new Error('useTeacher must be used inside <TeacherProvider>');
  return ctx;
}
