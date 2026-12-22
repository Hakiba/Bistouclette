/** Opérations sur une liste sans modifier l'originale (état React). */

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  const next = items.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export const insertAt = <T>(items: T[], index: number, item: T): T[] => [
  ...items.slice(0, index),
  item,
  ...items.slice(index),
];

export const replaceAt = <T>(items: T[], index: number, value: T): T[] =>
  items.map((item, position) => (position === index ? value : item));

export const removeAt = <T>(items: T[], index: number): T[] =>
  items.filter((_, position) => position !== index);
