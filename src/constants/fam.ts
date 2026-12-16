// Цвета дизайн-системы FAM (из Figma) — общие для всех трёх ролей.
export const FAM = {
  primary: '#381240',
  brand: '#DAD2DC',
  lilac: '#A8A2BB',
  muted: '#7A7282',
  text: '#1C1220',
  bg: '#F6F3F7',
  surface: '#FFFFFF',
  line: '#ECE7EE',
  white: '#FFFFFF',
  success: '#2BA66A',
  danger: '#D24B63',
  warning: '#E39A2D',
  hallBY: '#E07ACF', // Бат-Ям
  hallPT: '#8E9BEA', // Петах-Тиква
  rental: '#7A7282',
} as const;

export type FamColor = keyof typeof FAM;
