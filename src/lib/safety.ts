import type { CollectionEntry } from 'astro:content';

export function readingTime(entry: CollectionEntry<'safety'>): string {
  if (entry.data.readingTime) return entry.data.readingTime;

  const words = (entry.body ?? '').trim().split(/\s+/u).filter(Boolean).length;
  return `${Math.max(1, Math.ceil(words / 220))} min read`;
}

export function postSlug(entry: CollectionEntry<'safety'>): string {
  return entry.id.replace(/^_generated\//, '').replace(/\.(?:md|mdx)$/i, '');
}

const sameDateOrder = ['graft-monitor-pilot', 'graft-135m-repro', 'sleight-bench-pilot'];

function sameDatePriority(slug: string): number {
  const index = sameDateOrder.indexOf(slug);
  return index === -1 ? sameDateOrder.length : index;
}

export function sortSafetyPosts(posts: CollectionEntry<'safety'>[], order: 'newest' | 'oldest' = 'newest') {
  const direction = order === 'newest' ? -1 : 1;
  return posts.toSorted((a, b) => {
    const dateOrder = direction * (a.data.date.valueOf() - b.data.date.valueOf());
    if (dateOrder) return dateOrder;

    const aSlug = postSlug(a);
    const bSlug = postSlug(b);
    return sameDatePriority(aSlug) - sameDatePriority(bSlug) || aSlug.localeCompare(bSlug);
  });
}
