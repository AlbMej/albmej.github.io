import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { postSlug } from '../../lib/safety';

export async function GET(context) {
  const posts = (await getCollection('safety'))
    .filter((post) => !post.data.draft)
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());

  return rss({
    title: 'AI safety notes by Alberto Mejia',
    description: 'Notes, projects, and open questions on AI safety.',
    site: context.site,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      description: post.data.summary,
      link: `/safety/${postSlug(post)}/`,
    })),
  });
}
