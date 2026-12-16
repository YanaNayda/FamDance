const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const addHours = (d: Date, h: number) => new Date(d.getTime() + h * HOUR);
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);
export const hoursBetween = (from: Date, to: Date) => (to.getTime() - from.getTime()) / HOUR;
