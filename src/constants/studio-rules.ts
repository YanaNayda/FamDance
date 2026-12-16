// Правила и цены студии по умолчанию — из утверждённой спецификации (docs/spec.md).
// Админ меняет их на экране «Настройки».
// ВАЖНО: окончательно правила должен применять сервер (Supabase), а не экран.

export const DEFAULT_RULES = {
  membershipDays: 31, // абонемент: 1 стиль + 1 зал, 31 календарный день
  activationMaxDays: 7, // старт = раньшее из: дата первого занятия / покупка + 7 дней
  cancelBeforeHours: 24, // отмена без списания — не позже чем за 24 ч
  bookingClosesHours: 2, // запись закрывается за 2 ч до начала
  bonusStreak: 8, // 8 занятий одного стиля подряд без пропусков → 9-е бесплатно
  freezeMaxDays: 14, // заморозка — только абонемент на 4 занятия, справка/билеты, до 14 дней на абонемент
  studioCancelBonusLessons: 1, // студия отменила → занятие возвращается
  studioCancelExtendDays: 7, // … и срок продлевается на 7 дней
  defaultCapacity: 12, // максимум участниц на занятии, листа ожидания нет
  teacherReplacementCounts: true, // замена тренера → занятие проходит как обычно
  unmarkedBookingIsCharged: true, // неотмеченная запись всё равно списывается
  trialOncePerStudent: true, // пробное — один раз на ученицу
  allowPrepurchase: true, // можно купить следующий абонемент заранее
  refundsAllowed: false, // деньги за абонемент не возвращаются
};

// Цены, ₪. «Ветеран» — старый прайс (ученицу отмечает админ вручную), «новый» — новый прайс.
// Скидка на второй стиль — когда у ученицы есть активный абонемент на другой стиль.
export const DEFAULT_PRICES = {
  veteran8: 500,
  veteran4: 350,
  veteranSecond88: 400,
  veteranSecond84: 260,
  veteranSecond44: 280,
  new8: 600,
  new4: 400,
  newSecond88: 450,
  newSecond84: 250,
  newSecond44: 300,
  trial: 70,
  single: 100,
};

export type Rules = typeof DEFAULT_RULES;
export type Prices = typeof DEFAULT_PRICES;
export type NumericRuleKey = { [K in keyof Rules]: Rules[K] extends number ? K : never }[keyof Rules];
export type BooleanRuleKey = { [K in keyof Rules]: Rules[K] extends boolean ? K : never }[keyof Rules];

// Цена абонемента по прайсу ученицы. second — второй стиль (есть активный абонемент на другой стиль).
export function membershipPrice(p: Prices, veteran: boolean, plan: 4 | 8, second: { firstPlan: 4 | 8 } | null): number {
  if (!second) return veteran ? (plan === 8 ? p.veteran8 : p.veteran4) : plan === 8 ? p.new8 : p.new4;
  // 8 занятий вторым стилем — всегда цена «8+8», даже если первый абонемент на 4 (иначе 8 занятий дешевле, чем 4)
  const combo = plan === 8 ? '88' : second.firstPlan === 4 ? '44' : '84';
  return p[`${veteran ? 'veteran' : 'new'}Second${combo}` as keyof Prices];
}
