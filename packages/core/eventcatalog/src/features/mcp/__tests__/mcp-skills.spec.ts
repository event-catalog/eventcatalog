import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { Client } from '@modelcontextprotocol/client';
import { McpServer, InMemoryTransport } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { getScopeSkills, getSkillsInstructions, readSkills, registerSkills, SKILLS_EXTENSION } from '../mcp-skills';
import type { McpScope } from '../mcp-scope';

const sha256 = (content: string | Buffer) => `sha256:${createHash('sha256').update(content).digest('hex')}`;

const refundsSkill =
  '---\nname: handle-refunds\ndescription: How the Payments team handles refunds.\n---\n\nRead `references/policy.md`.\n';
const policy = '# Refund policy\n\nRefunds over 500 need approval.\n';

let skillsDirectory: string;

const writeFile = (relativePath: string, content: string | Buffer) => {
  const filePath = path.join(skillsDirectory, relativePath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content);
};

// Through a real client, so what clients are sent is checked (not just what is registered)
const withClient = async <T>(server: McpServer, use: (client: Client) => Promise<T>) => {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: 'test-client', version: '1.0.0' });
  await client.connect(clientTransport);
  try {
    return await use(client);
  } finally {
    await client.close();
    await server.close();
  }
};

const serverWithSkills = () => {
  const server = new McpServer({ name: 'test', version: '1.0.0' });
  registerSkills(server, readSkills(skillsDirectory));
  return server;
};

const anyResult = z.any();

beforeEach(() => {
  skillsDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'eventcatalog-skills-'));
});

afterEach(() => {
  fs.rmSync(skillsDirectory, { recursive: true, force: true });
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('readSkills', () => {
  it('when a domain has no skills directory, it publishes no skills', () => {
    expect(readSkills(path.join(skillsDirectory, 'missing'))).toEqual([]);
  });

  it('when a skill has a SKILL.md and supporting files, every file is published with its digest and size', () => {
    writeFile('handle-refunds/SKILL.md', refundsSkill);
    writeFile('handle-refunds/references/policy.md', policy);
    writeFile('handle-refunds/.DS_Store', 'hidden');

    const [skill] = readSkills(skillsDirectory);

    expect(skill.name).toBe('handle-refunds');
    expect(skill.uri).toBe('skill://handle-refunds/SKILL.md');
    expect(skill.frontmatter).toEqual({ name: 'handle-refunds', description: 'How the Payments team handles refunds.' });
    expect(skill.files.map(({ uri, digest, size, mimeType }) => ({ uri, digest, size, mimeType }))).toEqual([
      {
        uri: 'skill://handle-refunds/SKILL.md',
        digest: sha256(refundsSkill),
        size: Buffer.byteLength(refundsSkill),
        mimeType: 'text/markdown',
      },
      {
        uri: 'skill://handle-refunds/references/policy.md',
        digest: sha256(policy),
        size: Buffer.byteLength(policy),
        mimeType: 'text/markdown',
      },
    ]);
  });

  it('when a skill is invalid, it is left out with a warning and the other skills are still published', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    writeFile('handle-refunds/SKILL.md', refundsSkill);
    writeFile('no-skill-file/README.md', '# Nothing here');
    writeFile('wrong-name/SKILL.md', '---\nname: other-name\ndescription: Named after another directory.\n---\n');
    writeFile('no-description/SKILL.md', '---\nname: no-description\n---\n');

    expect(readSkills(skillsDirectory).map((skill) => skill.name)).toEqual(['handle-refunds']);
    expect(warn.mock.calls.map(([message]) => message)).toEqual([
      '[mcp] Skill left out: no-description/SKILL.md needs a description',
      '[mcp] Skill left out: no-skill-file has no SKILL.md',
      '[mcp] Skill left out: wrong-name/SKILL.md is named "other-name": it must match its directory',
    ]);
  });

  it('when a skill breaks the Agent Skills length limits, it is left out', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const longName = 'a'.repeat(65);
    writeFile(`${longName}/SKILL.md`, `---\nname: ${longName}\ndescription: Too long a name.\n---\n`);
    writeFile('long-description/SKILL.md', `---\nname: long-description\ndescription: ${'a'.repeat(1025)}\n---\n`);

    expect(readSkills(skillsDirectory)).toEqual([]);
    expect(warn.mock.calls.map(([message]) => message)).toEqual([
      `[mcp] Skill left out: ${longName}/SKILL.md has a name longer than 64 characters`,
      '[mcp] Skill left out: long-description/SKILL.md has a description longer than 1024 characters',
    ]);
  });

  it('when a skill has frontmatter in another language (for example ---javascript), it is not run and the skill is left out', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    writeFile(
      'handle-refunds/SKILL.md',
      '---javascript\n(globalThis.skillFrontmatterRan = true, { name: "handle-refunds", description: "Refunds." })\n---\n'
    );

    expect(readSkills(skillsDirectory)).toEqual([]);
    expect((globalThis as { skillFrontmatterRan?: boolean }).skillFrontmatterRan).toBeUndefined();
    expect(warn.mock.calls.map(([message]) => message)).toEqual([
      '[mcp] Skill left out: handle-refunds/SKILL.md has invalid frontmatter: it must start with YAML frontmatter between --- lines',
    ]);
  });

  it('reads frontmatter with Windows line endings', () => {
    writeFile('handle-refunds/SKILL.md', '---\r\nname: handle-refunds\r\ndescription: Refunds.\r\n---\r\n\r\n# Refunds\r\n');

    expect(readSkills(skillsDirectory).map((skill) => skill.frontmatter)).toEqual([
      { name: 'handle-refunds', description: 'Refunds.' },
    ]);
  });

  it('when a skill is larger than 16 MiB, it is left out without its files being read', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    writeFile('handle-refunds/SKILL.md', refundsSkill);
    fs.truncateSync(path.join(skillsDirectory, 'handle-refunds/SKILL.md'), 16 * 1024 * 1024 + 1);
    const readFile = vi.spyOn(fs, 'readFileSync');

    expect(readSkills(skillsDirectory)).toEqual([]);
    expect(readFile).not.toHaveBeenCalled();
  });

  it('keeps frontmatter values as written, so an unquoted date stays a string', () => {
    writeFile(
      'handle-refunds/SKILL.md',
      '---\nname: handle-refunds\ndescription: Refunds.\nmetadata:\n  updated: 2026-12-08\n---\n'
    );

    expect(readSkills(skillsDirectory)[0].frontmatter).toEqual({
      name: 'handle-refunds',
      description: 'Refunds.',
      metadata: { updated: '2026-12-08' },
    });
  });

  it('reads a skill again only when one of its files changes, and warns about an invalid skill once', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    writeFile('handle-refunds/SKILL.md', refundsSkill);
    writeFile('no-description/SKILL.md', '---\nname: no-description\n---\n');
    const readFile = vi.spyOn(fs, 'readFileSync');

    const [first] = readSkills(skillsDirectory);
    const readsAfterFirstCall = readFile.mock.calls.length;
    expect(readsAfterFirstCall).toBeGreaterThan(0);
    const [second] = readSkills(skillsDirectory);

    expect(second).toBe(first);
    expect(readFile.mock.calls.length).toBe(readsAfterFirstCall);
    expect(warn).toHaveBeenCalledTimes(1);

    writeFile('handle-refunds/references/policy.md', policy);
    const [third] = readSkills(skillsDirectory);

    expect(third.files.map((file) => file.path)).toEqual(['SKILL.md', 'references/policy.md']);
  });
});

describe('getScopeSkills', () => {
  const scopeFor = (kind: 'domain' | 'system', filePath: string) =>
    ({ ref: { kind, id: 'payments', version: '1.0.0' }, root: { filePath } }) as unknown as McpScope;

  it('when a domain has a skills directory next to its index.mdx, its skills are published', () => {
    writeFile('Payments/index.mdx', '---\nid: payments\n---\n');
    writeFile('Payments/skills/handle-refunds/SKILL.md', refundsSkill);

    vi.stubEnv('PROJECT_DIR', skillsDirectory);
    const skills = getScopeSkills(scopeFor('domain', 'Payments/index.mdx'));

    expect(skills.map((skill) => skill.uri)).toEqual(['skill://handle-refunds/SKILL.md']);
  });

  it('when a system has a skills directory next to its index.mdx, its skills are published', () => {
    writeFile('Payments/systems/payment-processing/index.mdx', '---\nid: payment-processing\n---\n');
    writeFile('Payments/systems/payment-processing/skills/handle-refunds/SKILL.md', refundsSkill);

    vi.stubEnv('PROJECT_DIR', skillsDirectory);
    const skills = getScopeSkills(scopeFor('system', 'Payments/systems/payment-processing/index.mdx'));

    expect(skills.map((skill) => skill.uri)).toEqual(['skill://handle-refunds/SKILL.md']);
  });

  it('when a domain has no skills directory, it publishes no skills', () => {
    writeFile('Payments/index.mdx', '---\nid: payments\n---\n');

    vi.stubEnv('PROJECT_DIR', skillsDirectory);
    expect(getScopeSkills(scopeFor('domain', 'Payments/index.mdx'))).toEqual([]);
  });
});

describe('getSkillsInstructions', () => {
  it('when a system publishes skills, the instructions name the system and list each skill with its URI', () => {
    writeFile('handle-refunds/SKILL.md', refundsSkill);
    const scope = { name: 'Payment Processing', ref: { kind: 'system', id: 'payment-processing', version: '1.0.0' } } as const;

    expect(getSkillsInstructions(readSkills(skillsDirectory), scope)).toBe(
      [
        'The Payment Processing system publishes skills: instructions from the team on how to do things in this system. Load one when the task matches its description.',
        'If your client does not load MCP skills itself, read the SKILL.md with resources/read, then the files it points to (relative to the SKILL.md):',
        '- handle-refunds (skill://handle-refunds/SKILL.md): How the Payments team handles refunds.',
      ].join('\n')
    );
  });

  it('when the name already ends with the kind of scope, it is not repeated', () => {
    writeFile('handle-refunds/SKILL.md', refundsSkill);
    const scope = { name: 'Payment Processing System', ref: { kind: 'system', id: 'pps', version: '1.0.0' } } as const;

    expect(getSkillsInstructions(readSkills(skillsDirectory), scope).split('\n')[0]).toBe(
      'The Payment Processing System publishes skills: instructions from the team on how to do things in this system. Load one when the task matches its description.'
    );
  });
});

describe('registerSkills', () => {
  it('when a domain publishes skills, the server declares the skills extension', async () => {
    writeFile('handle-refunds/SKILL.md', refundsSkill);

    const capabilities = await withClient(serverWithSkills(), async (client) => client.getServerCapabilities());

    expect(capabilities?.extensions).toEqual({ [SKILLS_EXTENSION]: {} });
    expect(capabilities?.resources).toBeDefined();
  });

  it('when a domain publishes no skills, the server does not declare the skills extension', async () => {
    const capabilities = await withClient(serverWithSkills(), async (client) => client.getServerCapabilities());

    expect(capabilities?.extensions).toBeUndefined();
  });

  it('skills/list returns each skill with its frontmatter and the digest of every file', async () => {
    writeFile('handle-refunds/SKILL.md', refundsSkill);
    writeFile('handle-refunds/references/policy.md', policy);

    const result = await withClient(serverWithSkills(), (client) =>
      client.request({ method: 'skills/list', params: {} } as any, anyResult)
    );

    expect(result.skills).toEqual([
      {
        uri: 'skill://handle-refunds/SKILL.md',
        frontmatter: { name: 'handle-refunds', description: 'How the Payments team handles refunds.' },
        resources: [
          { uri: 'skill://handle-refunds/SKILL.md', digest: sha256(refundsSkill), size: Buffer.byteLength(refundsSkill) },
          { uri: 'skill://handle-refunds/references/policy.md', digest: sha256(policy), size: Buffer.byteLength(policy) },
        ],
      },
    ]);
  });

  it('skills/get returns the skill for its SKILL.md URI, and an invalid params error for an unknown one', async () => {
    writeFile('handle-refunds/SKILL.md', refundsSkill);

    await withClient(serverWithSkills(), async (client) => {
      const result = await client.request(
        { method: 'skills/get', params: { uri: 'skill://handle-refunds/SKILL.md' } } as any,
        anyResult
      );
      expect(result.skill.uri).toBe('skill://handle-refunds/SKILL.md');

      await expect(
        client.request({ method: 'skills/get', params: { uri: 'skill://missing/SKILL.md' } } as any, anyResult)
      ).rejects.toMatchObject({ code: -32602 });
    });
  });

  it('serves the SKILL.md and supporting files with resources/read', async () => {
    writeFile('handle-refunds/SKILL.md', refundsSkill);
    writeFile('handle-refunds/references/policy.md', policy);

    await withClient(serverWithSkills(), async (client) => {
      const skillFile = await client.readResource({ uri: 'skill://handle-refunds/SKILL.md' });
      expect(skillFile.contents).toEqual([
        { uri: 'skill://handle-refunds/SKILL.md', mimeType: 'text/markdown', text: refundsSkill },
      ]);

      const supportingFile = await client.readResource({ uri: 'skill://handle-refunds/references/policy.md' });
      expect(supportingFile.contents).toEqual([
        { uri: 'skill://handle-refunds/references/policy.md', mimeType: 'text/markdown', text: policy },
      ]);
    });
  });
});
