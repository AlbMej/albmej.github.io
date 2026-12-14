import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const safety = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/safety' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    kicker: z.enum(['Experiment', 'Research note', 'Essay', 'Reading', 'Replication', 'Tutorial']),
    summary: z.string(),
    tags: z.array(z.string()),
    readingTime: z.string().optional(),
    draft: z.boolean().default(false),
    featured: z.boolean().default(false),
    lede: z.string().optional(),
  }),
});

export const collections = { safety };
