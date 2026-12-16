import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { supabase } from './supabase';

export interface Named { id: string; name: string }
export interface Teacher { id: string; first_name: string | null; last_name: string | null; role: string }
export interface PlanType { id: string; name: string; lessons: number; tier: 'new' | 'veteran'; price: number }

/** Halls, styles, teachers and plan types, reloaded whenever the screen gets focus. */
export function useReference() {
  const [halls, setHalls] = useState<Named[]>([]);
  const [styles, setStyles] = useState<Named[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [plans, setPlans] = useState<PlanType[]>([]);

  const reload = useCallback(async () => {
    const [h, s, tch, p] = await Promise.all([
      supabase.from('halls').select('id, name').order('name'),
      supabase.from('styles').select('id, name').order('name'),
      supabase.from('teachers_v').select('*').order('first_name'),
      supabase.from('plan_types').select('id, name, lessons, tier, price').eq('active', true).order('tier').order('lessons', { ascending: false }),
    ]);
    setHalls(h.data ?? []);
    setStyles(s.data ?? []);
    setTeachers(tch.data ?? []);
    setPlans(p.data ?? []);
  }, []);

  useFocusEffect(useCallback(() => { reload(); }, [reload]));
  return { halls, styles, teachers, plans, reload };
}

export const personName = (p: { first_name: string | null; last_name: string | null }) =>
  [p.first_name, p.last_name].filter(Boolean).join(' ');
