// On the web the browser's own localStorage is used (undefined during static rendering).
export const authStorage = typeof window !== 'undefined' ? window.localStorage : undefined;
