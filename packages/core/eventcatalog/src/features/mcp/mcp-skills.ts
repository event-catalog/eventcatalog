import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import yaml from 'js-yaml';
import { z } from 'zod';
import { ProtocolError, ProtocolErrorCode, type McpServer } from '@modelcontextprotocol/server';
import { getAbsoluteFilePathForAstroFile } from '@utils/files';
import type { McpScope } from './mcp-scope';

/**
 * Skills over MCP (SEP-2640, https://modelcontextprotocol.io/extensions/skills/overview).
 *
 * A domain or system can publish Agent Skills (https://agentskills.io/specification) next to its docs:
 *
 *   domains/Payments/index.mdx
 *   domains/Payments/skills/handle-refunds/SKILL.md
 *   domains/Payments/skills/handle-refunds/references/refund-policy.md
 *
 * Its MCP server (/docs/mcp/domains/payments, or /docs/mcp/systems/<id> for a system) lists them with skills/list and skills/get, and serves their
 * files as resources (skill://handle-refunds/SKILL.md), so clients load a skill only when the model needs it.
 */

export const SKILLS_EXTENSION = 'io.modelcontextprotocol/skills';

/** Limits from the extension: hosts must support skills up to these sizes, and servers should not go over them */
const MAX_FILES_PER_SKILL = 512;
const MAX_BYTES_PER_SKILL = 16 * 1024 * 1024;

/** Naming rules from the Agent Skills specification */
const SKILL_NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_NAME_LENGTH = 64;
const MAX_DESCRIPTION_LENGTH = 1024;

/** YAML frontmatter: a `---` line, the YAML, then a closing `---` line. Nothing may follow the opening dashes */
const FRONTMATTER = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

/**
 * Reads the frontmatter of a SKILL.md as YAML only. Skills can come from other catalogs (federation), so this does not
 * use gray-matter: it picks a parser from the text after the opening dashes, and `---javascript` runs the frontmatter
 * with eval. The JSON schema also keeps values as written: an unquoted date stays a string instead of becoming a Date
 * (the extension sends the frontmatter as a verbatim copy).
 */
export const parseSkillFrontmatter = (content: string): Record<string, unknown> => {
  const match = content.match(FRONTMATTER);
  if (!match) throw new Error('it must start with YAML frontmatter between --- lines');
  const data = yaml.load(match[1], { schema: yaml.JSON_SCHEMA }) ?? {};
  if (typeof data !== 'object' || Array.isArray(data)) throw new Error('the frontmatter must be a YAML mapping');
  return data as Record<string, unknown>;
};

const TEXT_MIME_TYPES: Record<string, string> = {
  '.md': 'text/markdown',
  '.mdx': 'text/markdown',
  '.txt': 'text/plain',
  '.json': 'application/json',
  '.yaml': 'application/yaml',
  '.yml': 'application/yaml',
  '.xml': 'application/xml',
  '.csv': 'text/csv',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.ts': 'text/typescript',
  '.py': 'text/x-python',
  '.sh': 'application/x-sh',
  '.sql': 'application/sql',
  '.avsc': 'application/json',
  '.proto': 'text/plain',
  '.graphql': 'application/graphql',
};

const BINARY_MIME_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
};

export type SkillFile = {
  uri: string;
  /** Path from the skill's root, with forward slashes (e.g. references/refund-policy.md) */
  path: string;
  mimeType: string;
  text: boolean;
  bytes: Buffer;
  digest: string;
  size: number;
};

export type Skill = {
  name: string;
  description: string;
  /** The URI of the skill's SKILL.md */
  uri: string;
  /** SKILL.md's frontmatter, as written */
  frontmatter: Record<string, unknown>;
  files: SkillFile[];
};

const getMimeType = (filePath: string) => {
  const extension = path.extname(filePath).toLowerCase();
  if (TEXT_MIME_TYPES[extension]) return { mimeType: TEXT_MIME_TYPES[extension], text: true };
  return { mimeType: BINARY_MIME_TYPES[extension] ?? 'application/octet-stream', text: false };
};

/** Every file in a directory and its subdirectories, leaving out hidden files and directories */
const listFiles = (directory: string): string[] =>
  fs
    .readdirSync(directory, { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith('.'))
    .flatMap((entry) => {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) return listFiles(entryPath);
      return entry.isFile() ? [entryPath] : [];
    })
    .sort();

const skillUri = (name: string, filePath: string) =>
  `skill://${name}/${filePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')}`;

type ReadSkillResult = Skill | { error: string };

/**
 * Skills are read on every MCP request (the server is created per request), so a skill is only read and hashed again
 * when one of its files is added, removed or changed. Checking that costs a stat of each file
 */
const skillCache = new Map<string, { fingerprint: string; result: ReadSkillResult }>();

/** Reads one skill directory, or returns why it can't be published (with a warning, once until it changes) */
export const readSkill = (skillDirectory: string): ReadSkillResult => {
  const filePaths = listFiles(skillDirectory);
  const stats = filePaths.map((filePath) => fs.statSync(filePath));
  const fingerprint = filePaths.map((filePath, index) => `${filePath}:${stats[index].size}:${stats[index].mtimeMs}`).join('\n');

  const cached = skillCache.get(skillDirectory);
  if (cached?.fingerprint === fingerprint) return cached.result;

  const result = checkAndReadSkill(skillDirectory, filePaths, stats);
  skillCache.set(skillDirectory, { fingerprint, result });
  if ('error' in result) console.warn(`[mcp] Skill left out: ${result.error}`);
  return result;
};

const checkAndReadSkill = (skillDirectory: string, filePaths: string[], stats: fs.Stats[]): ReadSkillResult => {
  const directoryName = path.basename(skillDirectory);
  if (!filePaths.includes(path.join(skillDirectory, 'SKILL.md'))) return { error: `${directoryName} has no SKILL.md` };

  if (filePaths.length > MAX_FILES_PER_SKILL) {
    return { error: `${directoryName} has ${filePaths.length} files: a skill can have at most ${MAX_FILES_PER_SKILL}` };
  }

  // Checked from the file sizes, before reading anything
  const totalSize = stats.reduce((total, stat) => total + stat.size, 0);
  if (totalSize > MAX_BYTES_PER_SKILL) {
    return { error: `${directoryName} is ${totalSize} bytes: a skill can be at most 16 MiB` };
  }

  return readSkillFiles(skillDirectory, filePaths);
};

const readSkillFiles = (skillDirectory: string, filePaths: string[]): ReadSkillResult => {
  const directoryName = path.basename(skillDirectory);

  let frontmatter: Record<string, unknown>;
  try {
    frontmatter = parseSkillFrontmatter(fs.readFileSync(path.join(skillDirectory, 'SKILL.md'), 'utf-8'));
  } catch (error) {
    return { error: `${directoryName}/SKILL.md has invalid frontmatter: ${(error as Error).message}` };
  }

  const { name, description } = frontmatter;
  if (typeof name !== 'string' || !SKILL_NAME.test(name)) {
    return { error: `${directoryName}/SKILL.md needs a name of lowercase letters, numbers and hyphens` };
  }
  if (name.length > MAX_NAME_LENGTH) {
    return { error: `${directoryName}/SKILL.md has a name longer than ${MAX_NAME_LENGTH} characters` };
  }
  if (name !== directoryName) return { error: `${directoryName}/SKILL.md is named "${name}": it must match its directory` };
  if (typeof description !== 'string' || !description.trim()) {
    return { error: `${directoryName}/SKILL.md needs a description` };
  }
  if (description.length > MAX_DESCRIPTION_LENGTH) {
    return { error: `${directoryName}/SKILL.md has a description longer than ${MAX_DESCRIPTION_LENGTH} characters` };
  }

  const files = filePaths.map((absolutePath): SkillFile => {
    const relativePath = path.relative(skillDirectory, absolutePath).split(path.sep).join('/');
    const bytes = fs.readFileSync(absolutePath);
    return {
      uri: skillUri(name, relativePath),
      path: relativePath,
      ...getMimeType(relativePath),
      bytes,
      digest: `sha256:${createHash('sha256').update(bytes).digest('hex')}`,
      size: bytes.length,
    };
  });

  return { name, description, uri: skillUri(name, 'SKILL.md'), frontmatter, files };
};

/** Reads every skill in a skills directory. Skills that can't be published are left out, with a warning */
export const readSkills = (skillsDirectory: string): Skill[] => {
  if (!fs.existsSync(skillsDirectory) || !fs.statSync(skillsDirectory).isDirectory()) return [];

  return fs
    .readdirSync(skillsDirectory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => {
      const skill = readSkill(path.join(skillsDirectory, entry.name));
      return 'error' in skill ? [] : [skill];
    });
};

/** The skills a domain or system publishes, from the skills directory next to its index.mdx (or its versioned index.mdx) */
export const getScopeSkills = (scope: McpScope): Skill[] => {
  if (!scope.root.filePath) return [];
  const scopeDirectory = path.dirname(getAbsoluteFilePathForAstroFile(scope.root.filePath));
  return readSkills(path.join(scopeDirectory, 'skills'));
};

const toSkillEntry = (skill: Skill) => ({
  uri: skill.uri,
  frontmatter: skill.frontmatter,
  resources: skill.files.map((file) => ({ uri: file.uri, digest: file.digest, size: file.size })),
});

/** "Payments domain", but "Payment Processing System" rather than "Payment Processing System system" */
const scopeLabel = ({ name, ref }: Pick<McpScope, 'name' | 'ref'>) =>
  name.toLowerCase().endsWith(` ${ref.kind}`) ? name : `${name} ${ref.kind}`;

export const getSkillsInstructions = (skills: Skill[], scope: Pick<McpScope, 'name' | 'ref'>) =>
  [
    `The ${scopeLabel(scope)} publishes skills: instructions from the team on how to do things in this ${scope.ref.kind}. Load one when the task matches its description.`,
    'If your client does not load MCP skills itself, read the SKILL.md with resources/read, then the files it points to (relative to the SKILL.md):',
    ...skills.map((skill) => `- ${skill.name} (${skill.uri}): ${skill.description}`),
  ].join('\n');

/** Advertises the skills extension and serves skills/list, skills/get and every skill file as a resource */
export function registerSkills(server: McpServer, skills: Skill[]) {
  if (skills.length === 0) return;

  server.server.registerCapabilities({ resources: {}, extensions: { [SKILLS_EXTENSION]: {} } });

  // Every skill is listed in one page, so the cursor is accepted and ignored
  server.server.setRequestHandler(
    'skills/list',
    { params: z.object({ cursor: z.string().optional() }).passthrough().optional() },
    async () => ({ skills: skills.map(toSkillEntry) })
  );

  server.server.setRequestHandler('skills/get', { params: z.object({ uri: z.string() }).passthrough() }, async ({ uri }) => {
    const skill = skills.find((candidate) => candidate.uri === uri);
    if (!skill) throw new ProtocolError(ProtocolErrorCode.InvalidParams, `Skill not found: ${uri}`);
    return { skill: toSkillEntry(skill) };
  });

  for (const skill of skills) {
    for (const file of skill.files) {
      const isSkillFile = file.path === 'SKILL.md';
      server.registerResource(
        isSkillFile ? `Skill: ${skill.name}` : `${skill.name}: ${file.path}`,
        file.uri,
        {
          mimeType: file.mimeType,
          ...(isSkillFile && { description: skill.description }),
        },
        async (uri: URL) => ({
          contents: [
            file.text
              ? { uri: uri.href, mimeType: file.mimeType, text: file.bytes.toString('utf-8') }
              : { uri: uri.href, mimeType: file.mimeType, blob: file.bytes.toString('base64') },
          ],
        })
      );
    }
  }
}
