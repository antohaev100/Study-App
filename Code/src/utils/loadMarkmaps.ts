export interface MarkmapFile {
  id: string;
  filename: string;
  title: string;
  markdown: string;
}

// Safely load all Markdown files from src/data/markmap/ (returns {} if folder is empty or missing)
const markmapModules = import.meta.glob<string>(
  ['../data/markmap/*.md', '../data/markmap/**/*.md'],
  { query: '?raw', import: 'default', eager: true }
);

function extractTitle(markdown: string, filename: string): string {
  // Strip optional YAML/JSON frontmatter
  const withoutFrontmatter = markdown.replace(/^---[\s\S]*?---\s*/, '');
  const headingMatch = withoutFrontmatter.match(/^#\s+(.+)$/m);
  if (headingMatch && headingMatch[1]) {
    return headingMatch[1].trim();
  }
  return filename.replace(/\.md$/i, '').replace(/[_-]+/g, ' ').trim();
}

export function getAllMarkmaps(): MarkmapFile[] {
  const maps: MarkmapFile[] = [];

  for (const [path, content] of Object.entries(markmapModules)) {
    if (typeof content !== 'string' || !content.trim()) continue;

    const filename = path.split('/').pop() || 'map.md';
    // Skip README files if someone places one in the folder
    if (filename.toLowerCase() === 'readme.md') continue;

    const id = path
      .replace(/^\.\.\/data\/markmap\//i, '')
      .replace(/\.md$/i, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');

    maps.push({
      id,
      filename,
      title: extractTitle(content, filename),
      markdown: content,
    });
  }

  maps.sort((a, b) => a.title.localeCompare(b.title));
  return maps;
}

export const rawMarkmaps: MarkmapFile[] = getAllMarkmaps();
