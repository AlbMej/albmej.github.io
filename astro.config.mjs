import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

const notebookConverter = new URL('./scripts/convert-notebooks.mjs', import.meta.url);
const notebookTemplate = new URL('./scripts/notebook-markdown.md.j2', import.meta.url);

const devNotebooks = {
  name: 'dev-notebooks',
  hooks: {
    'astro:config:setup': ({ command, addWatchFile }) => {
      if (command !== 'dev') return;

      addWatchFile(notebookConverter);
      addWatchFile(notebookTemplate);
      execFileSync(process.execPath, [fileURLToPath(notebookConverter)], {
        stdio: 'inherit',
      });
    },
  },
};

export default defineConfig({
  site: 'https://www.albertomejia.com',
  trailingSlash: 'always',
  output: 'static',
  integrations: [devNotebooks, mdx(), sitemap()],
  markdown: {
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
      defaultColor: false,
      wrap: true,
    },
  },
});
