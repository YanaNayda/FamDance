import { addDays, localDate } from '@fam/rules';
import { supabase } from './supabase';

export interface ScheduleItem {
  id: string;
  starts_at: string;
  session_date: string;
  duration_min: number;
  capacity: number;
  status: 'scheduled' | 'cancelled';
  cancel_reason: string | null;
  style_id: string;
  style_name: string;
  hall_id: string;
  hall_name: string;
  hall_address: string;
  teacher_id: string | null;
  teacher_name: string;
  substitute_teacher_id: string | null;
  substitute_name: string;
  booked_count: number;
}

/** Sessions from `fromDays` to `toDays` relative to today (studio time zone). */
export async function loadSchedule(fromDays: number, toDays: number, filter?: { teacherId?: string }) {
  const today = localDate(new Date());
  let q = supabase
    .from('schedule_v')
    .select('*')
    .gte('session_date', addDays(today, fromDays))
    .lte('session_date', addDays(today, toDays))
    .order('starts_at');
  if (filter?.teacherId) q = q.or(`teacher_id.eq.${filter.teacherId},substitute_teacher_id.eq.${filter.teacherId}`);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as ScheduleItem[];
}

export function groupByDate(items: ScheduleItem[]) {
  const groups = new Map<string, ScheduleItem[]>();
  for (const i of items) groups.set(i.session_date, [...(groups.get(i.session_date) ?? []), i]);
  return [...groups.entries()];
}
