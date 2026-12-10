import { spawnSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const notebookDir = path.join(root, 'notebooks');
const notebookTemplate = fileURLToPath(new URL('./notebook-markdown.md.j2', import.meta.url));
const contentDir = path.join(root, 'src', 'content', 'safety', '_generated');
const publicSafetyDir = path.join(root, 'public', 'safety');

function pythonCandidates() {
  return process.platform === 'win32'
    ? [{ command: 'python', prefix: [] }, { command: 'py', prefix: ['-3'] }]
    : [{ command: 'python3', prefix: [] }, { command: 'python', prefix: [] }];
}

function runPython(candidate, args) {
  return spawnSync(candidate.command, [...candidate.prefix, ...args], {
    cwd: root,
    encoding: 'utf8',
    windowsHide: true,
  });
}

function findNotebookRunner() {
  for (const candidate of pythonCandidates()) {
    const probe = runPython(candidate, ['-m', 'nbconvert', '--version']);
    if (probe.status === 0) return candidate;
  }
  return null;
}

function yamlFrontmatterFromNotebook(notebook) {
  for (const cell of notebook.cells ?? []) {
    if (cell.cell_type !== 'markdown') continue;
    const text = Array.isArray(cell.source) ? cell.source.join('') : String(cell.source ?? '');
    const match = text.match(/^\s*---\s*\r?\n([\s\S]*?)\r?\n---\s*(?:\r?\n|$)/m);
    if (match) return match[1]; // Preserve all supplied fields, including unknown ones.
  }
  return null;
}

function removeYamlFence(markdown) {
  return markdown.replace(/(^|\n)---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?=\r?\n|$)/, '$1').trimStart();
}

function yamlQuote(value) {
  return JSON.stringify(value);
}

function safeSlug(filename) {
  const slug = path.basename(filename, path.extname(filename)).replace(/_/g, '-');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug)) {
    throw new Error(`Notebook name must use only letters, numbers, hyphens, and underscores: ${filename}`);
  }
  return slug;
}

async function walkFiles(directory) {
  try {
    const entries = await fs.readdir(directory, { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) files.push(...await walkFiles(fullPath));
      else if (entry.isFile()) files.push(fullPath);
    }
    return files;
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function convertNotebook(notebookPath, runner) {
  const sourceSlug = path.basename(notebookPath, path.extname(notebookPath));
  const slug = safeSlug(path.basename(notebookPath));
  const notebook = JSON.parse(await fs.readFile(notebookPath, 'utf8'));
  let suppliedFrontmatter = yamlFrontmatterFromNotebook(notebook);
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'astro-notebook-'));
  const assetFolder = `${slug}_files`;

  try {
    const result = runPython(runner, [
      '-m', 'nbconvert',
      '--to', 'markdown',
      '--template-file', notebookTemplate,
      '--output-dir', tempDir,
      '--output', slug,
      `--NbConvertApp.output_files_dir=${assetFolder}`,
      '--ExecutePreprocessor.enabled=False',
      notebookPath,
    ]);
    if (result.status !== 0) {
      const details = (result.stderr || result.stdout || '').trim();
      throw new Error(`nbconvert failed for ${path.basename(notebookPath)}${details ? `:\n${details}` : ''}`);
    }

    const generatedMarkdown = path.join(tempDir, `${slug}.md`);
    let body = await fs.readFile(generatedMarkdown, 'utf8');
    if (suppliedFrontmatter) {
      body = removeYamlFence(body);
    } else {
      const titleMatch = body.match(/^#\s+(.+?)\s*#*\s*$/m);
      if (!titleMatch) {
        throw new Error(`${path.basename(notebookPath)} has no YAML frontmatter or first-level Markdown heading; add a title heading.`);
      }
      const fallbackFrontmatter = [
        `title: ${yamlQuote(titleMatch[1].trim())}`,
        'date: 2000-01-01',
        'kicker: Research note',
        'summary: ""',
        'tags: []',
        'draft: true',
      ].join('\n');
      body = removeYamlFence(body);
      suppliedFrontmatter = fallbackFrontmatter;
    }

    const notebookAssets = path.join(tempDir, assetFolder);
    const assetFiles = (await walkFiles(notebookAssets)).sort();
    const publicPostDir = path.join(publicSafetyDir, slug);
    await fs.mkdir(publicPostDir, { recursive: true });
    for (const existing of await fs.readdir(publicPostDir)) {
      if (existing.startsWith('notebook-output-')) {
        await fs.rm(path.join(publicPostDir, existing), { force: true });
      }
    }

    const assetMap = new Map();
    for (const sourcePath of assetFiles) {
      const extension = path.extname(sourcePath).toLowerCase();
      if (!['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp'].includes(extension)) continue;
      const outputName = `notebook-output-${path.basename(sourcePath)}`;
      await fs.copyFile(sourcePath, path.join(publicPostDir, outputName));
      assetMap.set(path.relative(notebookAssets, sourcePath).split(path.sep).join('/'), outputName);
    }

    const sourceImageDir = path.join(publicSafetyDir, sourceSlug, 'images');
    const sourceImages = new Set((await walkFiles(sourceImageDir)).map((file) =>
      path.relative(sourceImageDir, file).split(path.sep).join('/'),
    ));
    body = body.replace(/\((?:[^()]*(?:_files|files)\/)?([^()]+\.(?:png|jpe?g|gif|svg|webp))\)/gi, (match, filename) => {
      const normalized = filename.replace(/^.*(?:_files|files)\//, '').replace(/^\//, '');
      const outputName = [...assetMap.entries()].find(([assetPath]) => assetPath === normalized || assetPath.endsWith(`/${normalized}`))?.[1];
      if (outputName) return `(/safety/${slug}/${outputName})`;
      const sourceImage = normalized.match(/^\.\/images\/(.+)$/);
      if (sourceImage && sourceImages.has(sourceImage[1])) {
        return `(/safety/${sourceSlug}/images/${sourceImage[1]})`;
      }
      return match;
    });

    const markdown = `---\n${suppliedFrontmatter}\n---\n\n<!-- Generated from notebooks/${path.basename(notebookPath)}; edit the notebook instead. -->\n\n${body.trimEnd()}\n`;
    await fs.mkdir(contentDir, { recursive: true });
    await fs.writeFile(path.join(contentDir, `${slug}.md`), markdown, 'utf8');
    console.log(`Converted notebooks/${path.basename(notebookPath)} → src/content/safety/_generated/${slug}.md`);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

async function main() {
  const names = (await fs.readdir(notebookDir, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name.endsWith('.ipynb'))
    .map((entry) => entry.name)
    .sort();
  const runner = findNotebookRunner();

  if (!runner) {
    if (names.length === 0) {
      console.warn('Notebook conversion skipped: Python with nbconvert is not installed, and no notebooks are present.');
      return;
    }
    throw new Error('Python with nbconvert is required because notebooks/*.ipynb exist. Install Python and run `python -m pip install nbconvert ipykernel`.');
  }

  for (const name of names) {
    await convertNotebook(path.join(notebookDir, name), runner);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
