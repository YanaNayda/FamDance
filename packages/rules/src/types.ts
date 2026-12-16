export type SubscriptionStatus =
  | 'pending_payment'
  | 'pending_activation'
  | 'active'
  | 'frozen'
  | 'expired';

export interface Subscription {
  id: string;
  studentId: string;
  styleId: string;
  hallId: string;
  /** Lessons included in the plan (4, 8, ...). */
  lessonsTotal: number;
  /** Current balance, derived from credit_ledger. */
  lessonsLeft: number;
  purchasedAt: Date;
  activatedAt: Date | null;
  expiresAt: Date | null;
  status: SubscriptionStatus;
  /** Freeze days already used on this membership. */
  frozenDays: number;
}

export interface ClassSession {
  id: string;
  styleId: string;
  hallId: string;
  startsAt: Date;
  capacity: number;
  bookedCount: number;
  status: 'scheduled' | 'cancelled';
}

export type Attendance = 'attended' | 'no_show' | 'unmarked';
export type BookingStatus = 'booked' | 'cancelled_on_time' | 'cancelled_late';

/** One past class of a student in one style, for the bonus streak. */
export interface StyleHistoryItem {
  startsAt: Date;
  bookingStatus: BookingStatus;
  attendance: Attendance;
}
