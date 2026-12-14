import fs from 'node:fs';
import path from 'node:path';

const root = process.argv[2];
const organizationName = process.argv[3];

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (!root) {
  fail('Usage: node assert-created-catalog.mjs <catalog-directory> [organization-name]');
}

const packageJsonPath = path.join(root, 'package.json');
if (!fs.existsSync(packageJsonPath)) {
  fail(`Missing ${packageJsonPath}`);
}

const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
const dependencies = packageJson.dependencies ?? {};

for (const name of ['@eventcatalog/core', '@eventcatalog/linter']) {
  if (!dependencies[name]) {
    fail(`package.json dependencies are missing ${name}`);
  }
}

const nodeModules = path.join(root, 'node_modules');
if (!fs.existsSync(nodeModules) || !fs.statSync(nodeModules).isDirectory()) {
  fail(`node_modules was not created at ${nodeModules}`);
}

const installed = fs.readdirSync(nodeModules);
if (installed.length === 0) {
  fail('node_modules is empty');
}

for (const name of ['@eventcatalog/core', '@eventcatalog/linter']) {
  const installedPackageJson = path.join(nodeModules, ...name.split('/'), 'package.json');
  if (!fs.existsSync(installedPackageJson)) {
    fail(`Installed package is missing: ${installedPackageJson}`);
  }
  const installedPackage = JSON.parse(fs.readFileSync(installedPackageJson, 'utf8'));
  if (installedPackage.name !== name) {
    fail(`Expected ${installedPackageJson} to be ${name}, got ${installedPackage.name}`);
  }
}

const configPath = path.join(root, 'eventcatalog.config.js');
if (!fs.existsSync(configPath)) {
  fail(`Template file is missing: ${configPath}`);
}

const config = fs.readFileSync(configPath, 'utf8');
if (!config.trim()) {
  fail(`${configPath} is empty`);
}

if (organizationName && !config.includes(organizationName)) {
  fail(`${configPath} does not include the organization name ${organizationName}`);
}

console.log(`Catalog at ${root} has @eventcatalog/core, @eventcatalog/linter, node_modules, and eventcatalog.config.js.`);
