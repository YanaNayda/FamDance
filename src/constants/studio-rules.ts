// Правила и цены студии по умолчанию (из анкеты). Админ меняет их на экране «Настройки».
// ВАЖНО: окончательно правила должен применять сервер (Supabase), а не экран.

export const DEFAULT_RULES = {
  membershipDays: 31, // абонемент действует 31 календарный день
  activationMaxDays: 7, // активация при первой записи, но не позже 7 дней после покупки
  cancelBeforeHours: 24, // отмена без списания — не позже чем за 24 ч
  bookingClosesHours: 2, // запись закрывается за 2 ч до начала
  bonusStreak: 8, // 8 занятий одного стиля подряд → 9-е бесплатно
  freezeMaxDays: 14, // заморозка — только абонемент на 4 занятия, до 14 дней
  studioCancelBonusLessons: 1, // студия отменила занятие → +1 занятие
  studioCancelExtendDays: 7, // … и продление срока абонемента (уточнить у студии!)
  teacherReplacementCounts: true, // замена тренера → занятие состоялось
  unmarkedBookingIsCharged: true, // неотмеченная запись всё равно списывается
  refundsAllowed: false, // деньги за абонемент не возвращаются
};

// Цены, ₪. «Ветеран» — старые ученицы, «новый» — новый прайс.
export const DEFAULT_PRICES = {
  veteran8: 500,
  veteran4: 350,
  new8: 600,
  new4: 400,
  trial: 70,
  single: 100,
  second88: 400, // скидка на второй стиль: 8+8 → второй 400
  second84: 260,
  second44: 280,
};

export type Rules = typeof DEFAULT_RULES;
export type Prices = typeof DEFAULT_PRICES;
export type NumericRuleKey = { [K in keyof Rules]: Rules[K] extends number ? K : never }[keyof Rules];
export type BooleanRuleKey = { [K in keyof Rules]: Rules[K] extends boolean ? K : never }[keyof Rules];
