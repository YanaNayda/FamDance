export type PriceList = 'veteran' | 'new';

export interface PlanType {
  id: string;
  lessons: number;
  priceList: PriceList;
  /** Prices in agorot (ILS * 100) to avoid float errors. */
  price: number;
  secondStylePrice: number | null;
  freezable: boolean;
}

export interface QuoteInput {
  plan: PlanType;
  /** Student already has an active membership in a different style (open question 2). */
  hasOtherActiveStyle: boolean;
}

export function quotePlan({ plan, hasOtherActiveStyle }: QuoteInput): { amount: number; secondStyleDiscount: boolean } {
  if (hasOtherActiveStyle && plan.secondStylePrice != null) {
    return { amount: plan.secondStylePrice, secondStyleDiscount: true };
  }
  return { amount: plan.price, secondStyleDiscount: false };
}

export const TRIAL_PRICE = 7000; // ₪70
export const DROP_IN_PRICE = 10000; // ₪100, added by admin only

export const formatIls = (agorot: number) => `₪${(agorot / 100).toFixed(agorot % 100 ? 2 : 0)}`;
