import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const script = path.join(__dirname, '../scripts/assert-created-catalog.mjs');
const directories: string[] = [];

function catalog(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ec-created-'));
  directories.push(root);
  return root;
}

function writePackage(root: string, name: string) {
  const directory = path.join(root, 'node_modules', ...name.split('/'));
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify({ name }) + '\n');
}

function writeCatalog(root: string, organizationName = 'CI') {
  fs.writeFileSync(
    path.join(root, 'package.json'),
    JSON.stringify({
      dependencies: {
        '@eventcatalog/core': '5.24.0',
        '@eventcatalog/linter': '1.7.0',
      },
    }) + '\n'
  );
  writePackage(root, '@eventcatalog/core');
  writePackage(root, '@eventcatalog/linter');
  fs.writeFileSync(path.join(root, 'eventcatalog.config.js'), `organizationName: '${organizationName}',\n`);
}

function assertCatalog(root: string, organizationName?: string) {
  const args = [script, root];
  if (organizationName) args.push(organizationName);
  return execFileSync(process.execPath, args, { encoding: 'utf8' });
}

afterEach(() => {
  for (const directory of directories.splice(0)) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

describe('assert-created-catalog', () => {
  it('accepts a catalog that installed core, the linter, and the template config', () => {
    const root = catalog();
    writeCatalog(root, 'CI');

    expect(assertCatalog(root, 'CI')).toContain('eventcatalog.config.js');
  });

  it('fails when @eventcatalog/core is not a dependency', () => {
    const root = catalog();
    writeCatalog(root);
    const packageJsonPath = path.join(root, 'package.json');
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
    delete packageJson.dependencies['@eventcatalog/core'];
    fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson));

    expect(() => assertCatalog(root)).toThrow(/missing @eventcatalog\/core/);
  });

  it('fails when node_modules does not contain the installed packages', () => {
    const root = catalog();
    writeCatalog(root);
    fs.rmSync(path.join(root, 'node_modules', '@eventcatalog', 'linter'), { recursive: true });

    expect(() => assertCatalog(root)).toThrow(/Installed package is missing/);
  });

  it('fails when the template config was not written', () => {
    const root = catalog();
    writeCatalog(root);
    fs.rmSync(path.join(root, 'eventcatalog.config.js'));

    expect(() => assertCatalog(root)).toThrow(/Template file is missing/);
  });
});
