import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import os from 'os';
import {
  loadConfig,
  loadConfigAsync,
  loadEventCatalogConfig,
  loadEventCatalogConfigAsync,
  shouldIgnoreFile,
  getEffectiveRules,
  applyRuleSeverity,
  parseRuleConfig,
  DEFAULT_RULES,
  DEFAULT_IGNORE_PATTERNS,
  type LinterConfig,
} from '../src/config';
import { ValidationError } from '../src/types';

describe('Configuration', () => {
  let tempDir: string;
  let configPath: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eventcatalog-test-'));
    configPath = path.join(tempDir, '.eventcatalogrc.js');
  });

  afterEach(() => {
    // Clean up temp directory
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  describe('loadConfig', () => {
    it('should return default config when no config file exists', () => {
      const config = loadConfig(tempDir);

      expect(config).toEqual({
        rules: DEFAULT_RULES,
        ignorePatterns: DEFAULT_IGNORE_PATTERNS,
        overrides: [],
      });
    });

    it('should load and merge config from .eventcatalogrc.js', () => {
      const configContent = `
        module.exports = {
          rules: {
            'schema/required-fields': 'warn',
            'refs/owner-exists': 'off',
          },
          ignorePatterns: ['**/archived/**', '**/drafts/**'],
          overrides: [
            {
              files: ['**/experimental/**'],
              rules: {
                'best-practices/owner-required': 'off'
              }
            }
          ]
        };
      `;

      fs.writeFileSync(configPath, configContent);

      const config = loadConfig(tempDir);

      expect(config.rules['schema/required-fields']).toBe('warn');
      expect(config.rules['refs/owner-exists']).toBe('off');
      expect(config.rules['schema/valid-email']).toBe('error'); // Should keep default
      expect(config.ignorePatterns).toEqual([...DEFAULT_IGNORE_PATTERNS, '**/archived/**', '**/drafts/**']);
      expect(config.overrides).toHaveLength(1);
      expect(config.overrides![0].files).toEqual(['**/experimental/**']);
    });

    it('should handle invalid config file gracefully', () => {
      fs.writeFileSync(configPath, 'invalid javascript content {');

      const config = loadConfig(tempDir);

      expect(config).toEqual({
        rules: DEFAULT_RULES,
        ignorePatterns: DEFAULT_IGNORE_PATTERNS,
        overrides: [],
      });
    });

    it('should load ESM config in a type module catalog', async () => {
      fs.writeFileSync(path.join(tempDir, 'package.json'), JSON.stringify({ type: 'module' }));
      fs.writeFileSync(
        configPath,
        `export default { rules: { 'schema/required-fields': 'warn' }, ignorePatterns: ['generated/**'] };`
      );

      const config = await loadConfigAsync(tempDir);

      expect(config.rules['schema/required-fields']).toBe('warn');
      expect(config.ignorePatterns).toEqual([...DEFAULT_IGNORE_PATTERNS, 'generated/**']);
    });
  });

  describe('loadEventCatalogConfig', () => {
    it('should return empty object when no eventcatalog.config.js exists', () => {
      const result = loadEventCatalogConfig(tempDir);
      expect(result).toEqual({});
    });

    it('should parse dependencies from eventcatalog.config.js', () => {
      const ecConfigPath = path.join(tempDir, 'eventcatalog.config.js');
      fs.writeFileSync(
        ecConfigPath,
        `module.exports = {
          dependencies: {
            events: [{ id: 'OrderPlaced', version: '1.0.0' }],
            commands: [{ id: 'CreateOrder' }],
            queries: [{ id: 'GetOrder' }],
            services: [{ id: 'PaymentService' }],
            domains: [{ id: 'Order', version: '1.0.0' }],
            systems: [{ id: 'OrderManagementSystem', version: '1.0.0' }],
          }
        };`
      );

      const result = loadEventCatalogConfig(tempDir);

      expect(result.event).toEqual([{ id: 'OrderPlaced', version: '1.0.0' }]);
      expect(result.command).toEqual([{ id: 'CreateOrder', version: undefined }]);
      expect(result.query).toEqual([{ id: 'GetOrder', version: undefined }]);
      expect(result.service).toEqual([{ id: 'PaymentService', version: undefined }]);
      expect(result.domain).toEqual([{ id: 'Order', version: '1.0.0' }]);
      expect(result.system).toEqual([{ id: 'OrderManagementSystem', version: '1.0.0' }]);
    });

    it('should return empty object when config has no dependencies', () => {
      const ecConfigPath = path.join(tempDir, 'eventcatalog.config.js');
      fs.writeFileSync(ecConfigPath, `module.exports = { title: 'My Catalog' };`);

      const result = loadEventCatalogConfig(tempDir);
      expect(result).toEqual({});
    });

    it('should handle invalid eventcatalog.config.js gracefully', () => {
      const ecConfigPath = path.join(tempDir, 'eventcatalog.config.js');
      fs.writeFileSync(ecConfigPath, 'invalid javascript {');

      const result = loadEventCatalogConfig(tempDir);
      expect(result).toEqual({});
    });

    it('should skip unknown plural keys in dependencies', () => {
      const ecConfigPath = path.join(tempDir, 'eventcatalog.config.js');
      fs.writeFileSync(
        ecConfigPath,
        `module.exports = {
          dependencies: {
            events: [{ id: 'OrderPlaced' }],
            unknownThings: [{ id: 'Something' }],
          }
        };`
      );

      const result = loadEventCatalogConfig(tempDir);
      expect(result.event).toEqual([{ id: 'OrderPlaced', version: undefined }]);
      expect(result['unknownThing']).toBeUndefined();
    });

    it('should filter out entries without a valid id', () => {
      const ecConfigPath = path.join(tempDir, 'eventcatalog.config.js');
      fs.writeFileSync(
        ecConfigPath,
        `module.exports = {
          dependencies: {
            events: [{ id: 'OrderPlaced' }, { version: '1.0.0' }, null, { id: 123 }],
          }
        };`
      );

      const result = loadEventCatalogConfig(tempDir);
      expect(result.event).toEqual([{ id: 'OrderPlaced', version: undefined }]);
    });
  });

  describe('loadEventCatalogConfigAsync', () => {
    const writeEventCatalogConfig = (content: string) => {
      fs.writeFileSync(path.join(tempDir, 'eventcatalog.config.js'), content);
    };

    const writeDirectoryStore = (resources: Record<string, unknown>) => {
      const storeDir = path.join(tempDir, '.eventcatalog', 'store');
      fs.mkdirSync(storeDir, { recursive: true });
      fs.writeFileSync(path.join(storeDir, 'directory.json'), JSON.stringify({ version: '1', resources }));
    };

    it('returns no dependencies when no eventcatalog.config.js exists', async () => {
      const result = await loadEventCatalogConfigAsync(tempDir);
      expect(result).toEqual({ dependencies: {}, unloadedDirectorySources: [] });
    });

    it('adds the users and teams from directory sources to dependencies', async () => {
      writeEventCatalogConfig(`
export default {
  dependencies: { users: [{ id: 'hand-listed' }] },
  directory: {
    sources: [
      {
        type: 'directory',
        name: 'github:my-org',
        loadUsers: async () => [{ id: 'dboyne', name: 'David Boyne' }],
        loadTeams: async () => [{ id: 'academic-life', name: 'Academic Life' }],
      },
      { type: 'directory', name: 'entra:tenant', loadTeams: async () => [{ id: 'data', name: 'Data' }] },
    ],
  },
};
`);

      const result = await loadEventCatalogConfigAsync(tempDir);

      expect(result.unloadedDirectorySources).toEqual([]);
      expect(result.dependencies.user).toEqual([
        { id: 'hand-listed', version: undefined },
        { id: 'dboyne', version: undefined },
      ]);
      expect(result.dependencies.team).toEqual([
        { id: 'academic-life', version: undefined },
        { id: 'data', version: undefined },
      ]);
    });

    it("loads the catalog's .env before the config, so sources can read tokens from it", async () => {
      fs.writeFileSync(path.join(tempDir, '.env'), 'LINTER_TEST_DIRECTORY_TEAM=from-env-file\n');
      writeEventCatalogConfig(`
const team = process.env.LINTER_TEST_DIRECTORY_TEAM;
module.exports = {
  directory: { sources: [{ type: 'directory', name: 'env', loadTeams: async () => [{ id: team, name: 'Team' }] }] },
};
`);

      try {
        const result = await loadEventCatalogConfigAsync(tempDir);
        expect(result.dependencies.team).toEqual([{ id: 'from-env-file', version: undefined }]);
      } finally {
        delete process.env.LINTER_TEST_DIRECTORY_TEAM;
      }
    });

    it('falls back to the users and teams EventCatalog last synced when a source fails', async () => {
      writeEventCatalogConfig(`
module.exports = {
  directory: {
    sources: [{
      type: 'directory',
      name: 'github:my-org',
      loadUsers: async () => { throw new Error('Bad credentials'); },
      loadTeams: async () => { throw new Error('Bad credentials'); },
    }],
  },
};
`);
      writeDirectoryStore({
        users: [{ id: 'dboyne', name: 'David Boyne', source: { provider: 'github' } }],
        teams: [{ id: 'academic-life', name: 'Academic Life', source: { provider: 'github' } }],
      });

      const result = await loadEventCatalogConfigAsync(tempDir);

      expect(result.unloadedDirectorySources).toEqual([]);
      expect(result.dependencies.user).toEqual([{ id: 'dboyne', version: undefined }]);
      expect(result.dependencies.team).toEqual([{ id: 'academic-life', version: undefined }]);
    });

    it('only falls back to the synced users and teams of the sources that failed', async () => {
      writeEventCatalogConfig(`
module.exports = {
  directory: {
    sources: [
      { type: 'directory', name: 'github:my-org', loadUsers: async () => [{ id: 'current-github-user', name: 'Current' }] },
      { type: 'directory', name: 'microsoft-entra:tenant', loadUsers: async () => { throw new Error('offline'); } },
    ],
  },
};
`);
      writeDirectoryStore({
        users: [
          { id: 'deleted-github-user', name: 'Deleted', source: { provider: 'github' } },
          { id: 'entra-user', name: 'Entra', source: { provider: 'microsoft-entra' } },
        ],
      });

      const result = await loadEventCatalogConfigAsync(tempDir);

      expect(result.unloadedDirectorySources).toEqual([]);
      expect(result.dependencies.user).toEqual([
        { id: 'current-github-user', version: undefined },
        { id: 'entra-user', version: undefined },
      ]);
    });

    it('treats a failed source as unloaded when the synced copy has nothing from it', async () => {
      writeEventCatalogConfig(`
module.exports = {
  directory: {
    sources: [{ type: 'directory', name: 'microsoft-entra:tenant', loadUsers: async () => { throw new Error('offline'); } }],
  },
};
`);
      writeDirectoryStore({ users: [{ id: 'github-user', name: 'GitHub', source: { provider: 'github' } }] });

      const result = await loadEventCatalogConfigAsync(tempDir);

      expect(result.unloadedDirectorySources).toEqual(['microsoft-entra:tenant']);
      expect(result.dependencies.user).toBeUndefined();
    });

    it('keeps a failed source unloaded when only another failed source has synced owners', async () => {
      writeEventCatalogConfig(`
module.exports = {
  directory: {
    sources: [
      { type: 'directory', name: 'github:my-org', loadUsers: async () => { throw new Error('Bad credentials'); } },
      { type: 'directory', name: 'microsoft-entra:tenant', loadUsers: async () => { throw new Error('offline'); } },
    ],
  },
};
`);
      writeDirectoryStore({ users: [{ id: 'github-user', name: 'GitHub', source: { provider: 'github' } }] });

      const result = await loadEventCatalogConfigAsync(tempDir);

      expect(result.unloadedDirectorySources).toEqual(['microsoft-entra:tenant']);
      expect(result.dependencies.user).toEqual([{ id: 'github-user', version: undefined }]);
    });

    it('uses every synced user and team when a directory source throws while the config loads', async () => {
      writeEventCatalogConfig(`
const microsoftEntraDirectory = () => { throw new Error('Microsoft Entra directory connector requires clientSecret.'); };
module.exports = { directory: { sources: [microsoftEntraDirectory()] } };
`);
      writeDirectoryStore({
        users: [{ id: 'entra-user', name: 'Entra', source: { provider: 'microsoft-entra' } }],
        teams: [{ id: 'platform', name: 'Platform', source: { provider: 'microsoft-entra' } }],
      });

      const result = await loadEventCatalogConfigAsync(tempDir);

      expect(result.unloadedDirectorySources).toEqual([]);
      expect(result.dependencies).toEqual({
        user: [{ id: 'entra-user', version: undefined }],
        team: [{ id: 'platform', version: undefined }],
      });
    });

    it("keeps a source's live users when only its teams fail to load", async () => {
      writeEventCatalogConfig(`
module.exports = {
  directory: {
    sources: [{
      type: 'directory',
      name: 'custom:hr',
      loadUsers: async () => [{ id: 'live-user', name: 'Live' }],
      loadTeams: async () => { throw new Error('teams endpoint down'); },
    }],
  },
};
`);
      writeDirectoryStore({
        users: [{ id: 'stale-user', name: 'Stale', source: { provider: 'custom' } }],
        teams: [{ id: 'synced-team', name: 'Team', source: { provider: 'custom' } }],
      });

      const result = await loadEventCatalogConfigAsync(tempDir);

      expect(result.unloadedDirectorySources).toEqual([]);
      expect(result.dependencies.user).toEqual([{ id: 'live-user', version: undefined }]);
      expect(result.dependencies.team).toEqual([{ id: 'synced-team', version: undefined }]);
    });

    it('reports the sources it could not load when there is no synced copy to fall back on', async () => {
      writeEventCatalogConfig(`
module.exports = {
  directory: {
    sources: [
      { type: 'directory', name: 'github:my-org', loadTeams: async () => { throw new Error('Bad credentials'); } },
      { type: 'directory', name: 'entra:tenant', loadUsers: async () => [{ id: 'dboyne', name: 'David Boyne' }] },
    ],
  },
};
`);

      const result = await loadEventCatalogConfigAsync(tempDir);

      expect(result.unloadedDirectorySources).toEqual(['github:my-org']);
      expect(result.dependencies.user).toEqual([{ id: 'dboyne', version: undefined }]);
    });
  });

  describe('parseRuleConfig', () => {
    it('should parse string severity', () => {
      const result = parseRuleConfig('warn');
      expect(result).toEqual({
        severity: 'warn',
        options: {},
      });
    });

    it('should parse array with severity and options', () => {
      const result = parseRuleConfig(['error', { max: 500 }]);
      expect(result).toEqual({
        severity: 'error',
        options: { max: 500 },
      });
    });
  });

  describe('shouldIgnoreFile', () => {
    it('should return false when no ignore patterns', () => {
      expect(shouldIgnoreFile('services/user-service/index.mdx', [])).toBe(false);
    });

    it('should ignore files matching patterns', () => {
      const patterns = ['**/archived/**', '**/drafts/**'];

      expect(shouldIgnoreFile('services/archived/old-service/index.mdx', patterns)).toBe(true);
      expect(shouldIgnoreFile('events/drafts/new-event/index.mdx', patterns)).toBe(true);
      expect(shouldIgnoreFile('services/user-service/index.mdx', patterns)).toBe(false);
    });

    it('should ignore files in dependencies directory by default', () => {
      expect(shouldIgnoreFile('dependencies/events/my.company.LocationSyncEvent/index.md', DEFAULT_IGNORE_PATTERNS)).toBe(true);
      expect(shouldIgnoreFile('dependencies/events/my.company.CarrierSyncEvent/index.md', DEFAULT_IGNORE_PATTERNS)).toBe(true);
      expect(shouldIgnoreFile('events/OrderPlaced/index.mdx', DEFAULT_IGNORE_PATTERNS)).toBe(false);
      expect(shouldIgnoreFile('services/user-service/index.mdx', DEFAULT_IGNORE_PATTERNS)).toBe(false);
    });

    it.each(['entities/review-dependencies/index.mdx', 'services/ReviewService/dependencies/index.mdx'])(
      'should only ignore the dependencies directory at the root by default, not %s',
      (file) => {
        expect(shouldIgnoreFile(file, DEFAULT_IGNORE_PATTERNS)).toBe(false);
      }
    );

    it.each(['services/drafts/**', '/services/drafts/**'])('should match %s from the root', (pattern) => {
      expect(shouldIgnoreFile('services/drafts/ReviewService/index.mdx', [pattern])).toBe(true);
      expect(shouldIgnoreFile('domains/Reviews/services/drafts/ReviewService/index.mdx', [pattern])).toBe(false);
    });

    it('should match a directory pattern without other slashes at any depth', () => {
      expect(shouldIgnoreFile('services/drafts/ReviewService/index.mdx', ['drafts/'])).toBe(true);
    });

    it('should ignore the dependencies of federated catalogs by default', () => {
      expect(
        shouldIgnoreFile('federated/inventory--abc/dependencies/events/ReviewSubmitted/index.md', DEFAULT_IGNORE_PATTERNS)
      ).toBe(true);
    });

    it('should handle single wildcard patterns', () => {
      const patterns = ['*.tmp', 'test-*'];

      expect(shouldIgnoreFile('services/temp.tmp', patterns)).toBe(true);
      expect(shouldIgnoreFile('events/test-event.mdx', patterns)).toBe(true);
      expect(shouldIgnoreFile('services/user-service.mdx', patterns)).toBe(false);
    });
  });

  describe('getEffectiveRules', () => {
    it('should return base rules when no overrides match', () => {
      const config = {
        rules: {
          'schema/required-fields': 'warn',
          'refs/owner-exists': 'error',
        },
        ignorePatterns: [],
        overrides: [],
      };

      const rules = getEffectiveRules('services/user-service/index.mdx', config);

      expect(rules['schema/required-fields']).toEqual({
        severity: 'warn',
        options: {},
      });
      expect(rules['refs/owner-exists']).toEqual({
        severity: 'error',
        options: {},
      });
    });

    it('should apply overrides when file matches pattern', () => {
      const config = {
        rules: {
          'schema/required-fields': 'warn',
          'refs/owner-exists': 'error',
        },
        ignorePatterns: [],
        overrides: [
          {
            files: ['**/experimental/**'],
            rules: {
              'refs/owner-exists': 'off',
              'best-practices/owner-required': 'warn',
            },
          },
        ],
      };

      const rules = getEffectiveRules('services/experimental/new-service/index.mdx', config);

      expect(rules['schema/required-fields']).toEqual({
        severity: 'warn',
        options: {},
      });
      expect(rules['refs/owner-exists']).toEqual({
        severity: 'off',
        options: {},
      });
      expect(rules['best-practices/owner-required']).toEqual({
        severity: 'warn',
        options: {},
      });
    });

    it('should match override patterns with a slash from the root, as ignorePatterns does', () => {
      const config: LinterConfig = {
        rules: { 'refs/owner-exists': 'error' },
        overrides: [{ files: ['services/**'], rules: { 'refs/owner-exists': 'off' } }],
      };

      expect(getEffectiveRules('services/ReviewService/index.mdx', config)['refs/owner-exists'].severity).toBe('off');
      expect(getEffectiveRules('domains/Reviews/services/ReviewService/index.mdx', config)['refs/owner-exists'].severity).toBe(
        'error'
      );
    });

    it('should apply multiple matching overrides', () => {
      const config = {
        rules: {
          'schema/required-fields': 'error',
        },
        ignorePatterns: [],
        overrides: [
          {
            files: ['**/experimental/**'],
            rules: {
              'schema/required-fields': 'warn',
            },
          },
          {
            files: ['**/experimental/new-**'],
            rules: {
              'schema/required-fields': 'off',
            },
          },
        ],
      };

      const rules = getEffectiveRules('services/experimental/new-service/index.mdx', config);

      expect(rules['schema/required-fields']).toEqual({
        severity: 'off',
        options: {},
      });
    });
  });

  describe('applyRuleSeverity', () => {
    const sampleErrors: ValidationError[] = [
      {
        type: 'schema',
        resource: 'service/user-service',
        field: 'summary',
        message: 'Summary is required for better documentation',
        file: 'services/user-service/index.mdx',
        severity: 'error',
      },
      {
        type: 'reference',
        resource: 'service/user-service',
        field: 'owners',
        message: 'Referenced user/team "missing-owner" does not exist',
        file: 'services/user-service/index.mdx',
        severity: 'error',
      },
    ];

    it('should filter out disabled rules', () => {
      const rules = {
        'best-practices/summary-required': { severity: 'off' as const, options: {} },
        'refs/owner-exists': { severity: 'error' as const, options: {} },
      };

      const result = applyRuleSeverity(sampleErrors, rules);

      expect(result).toHaveLength(1);
      expect(result[0].message).toContain('Referenced user/team');
    });

    it('should convert warn severity to warning', () => {
      const rules = {
        'best-practices/summary-required': { severity: 'warn' as const, options: {} },
        'refs/owner-exists': { severity: 'error' as const, options: {} },
      };

      const result = applyRuleSeverity(sampleErrors, rules);

      expect(result).toHaveLength(2);
      expect(result[0].severity).toBe('warning');
      expect(result[1].severity).toBe('error');
    });

    it('should keep error severity as error', () => {
      const rules = {
        'best-practices/summary-required': { severity: 'error' as const, options: {} },
        'refs/owner-exists': { severity: 'error' as const, options: {} },
      };

      const result = applyRuleSeverity(sampleErrors, rules);

      expect(result).toHaveLength(2);
      expect(result[0].severity).toBe('error');
      expect(result[1].severity).toBe('error');
    });

    it('should handle mixed known and unknown rules', () => {
      const rules = {
        'best-practices/summary-required': { severity: 'warn' as const, options: {} },
        'refs/owner-exists': { severity: 'error' as const, options: {} },
        'unknown/rule': { severity: 'off' as const, options: {} },
      };

      const result = applyRuleSeverity(sampleErrors, rules);

      // Both errors should be kept - summary as warning, reference as error
      expect(result).toHaveLength(2);
      expect(result[0].severity).toBe('warning'); // summary rule was set to warn
      expect(result[1].severity).toBe('error'); // reference rule was set to error
    });

    it('should map email validation errors correctly', () => {
      const emailError: ValidationError = {
        type: 'schema',
        resource: 'user/john-doe',
        field: 'email',
        message: 'email: Invalid email',
        file: 'users/john-doe.mdx',
        severity: 'error',
      };

      const rules = {
        'schema/valid-email': { severity: 'warn' as const, options: {} },
      };

      const result = applyRuleSeverity([emailError], rules);

      expect(result).toHaveLength(1);
      expect(result[0].severity).toBe('warning'); // email rule was set to warn
    });
  });
});
