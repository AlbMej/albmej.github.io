import type { CollectionEntry } from 'astro:content';

export function readingTime(entry: CollectionEntry<'safety'>): string {
  if (entry.data.readingTime) return entry.data.readingTime;

  const words = (entry.body ?? '').trim().split(/\s+/u).filter(Boolean).length;
  return `${Math.max(1, Math.ceil(words / 220))} min read`;
}

export function postSlug(entry: CollectionEntry<'safety'>): string {
  return entry.id.replace(/^_generated\//, '').replace(/\.(?:md|mdx)$/i, '');
}
