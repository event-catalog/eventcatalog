import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const sourceDirectory = path.resolve(import.meta.dirname, '..');

// Embeds are standalone pages that load their diagram libraries from a CDN
const standalonePages = new Set(['pages/diagrams/[id]/[version]/embed.astro']);

const findMarkdownPages = async () => {
  const files = await fs.readdir(sourceDirectory, { recursive: true });
  const pages: Array<{ file: string; source: string }> = [];

  for (const file of files.filter((name) => name.endsWith('.astro'))) {
    const source = await fs.readFile(path.join(sourceDirectory, file), 'utf8');
    const name = file.split(path.sep).join('/');
    if (/import \{[^}]*\brender\b[^}]*\} from 'astro:content'/.test(source) && !standalonePages.has(name))
      pages.push({ file: name, source });
  }

  return pages;
};

// Every markdown page turns ```mermaid and ```plantuml blocks into a "Loading graph..." placeholder. The browser draws
// the diagram, so a page without the renderer shows "Loading graph..." forever.
describe('pages that render markdown', () => {
  it('finds the pages that render markdown', async () => {
    const pages = (await findMarkdownPages()).map(({ file }) => file);

    expect(pages).toContain('pages/docs/[type]/[id]/[version]/index.astro');
    expect(pages).toContain('pages/docs/teams/[id]/index.astro');
    expect(pages).toContain('pages/docs/[type]/[id]/[version]/changelog/_ChangelogPage.astro');
  });

  it('include the diagram renderer', async () => {
    const missing = (await findMarkdownPages())
      .filter(({ source }) => !/<DiagramRenderer\s*\/>/.test(source))
      .map(({ file }) => file);

    expect(missing).toEqual([]);
  });
});
