import { describe, it, expect } from 'vitest';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { extractResourceInfo, scanCatalogFiles } from '../src/scanner';

describe('extractResourceInfo', () => {
  it('excludes generated resources and dependency fixtures while preserving nested and federated content', async () => {
    const rootDir = await fs.mkdtemp(path.join(os.tmpdir(), 'eventcatalog-linter-artifacts-'));
    const sources = ['domains/orders/services/orders-api/index.mdx', 'federated/payments/events/paid/index.mdx'];
    const artifacts = [
      'dist/generated/domains/orders/services/orders-api/index.mdx',
      'dist/generated/events/paid/index.mdx',
      'federated/payments/dist/events/paid/index.mdx',
      'node_modules/example/events/paid/index.mdx',
      'node_modules/example/entities/order/index.mdx',
      'federated/payments/node_modules/example/containers/database/index.mdx',
    ];
    try {
      for (const file of [...sources, ...artifacts]) {
        const filePath = path.join(rootDir, file);
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        await fs.writeFile(filePath, '---\nid: test\nname: Test\nversion: 1.0.0\n---\n');
      }
      const files = await scanCatalogFiles(rootDir);
      expect(files.map((file) => file.relativePath).sort()).toEqual(sources.sort());
    } finally {
      await fs.rm(rootDir, { recursive: true, force: true });
    }
  });

  it('should extract simple resource id', () => {
    const result = extractResourceInfo('services/user-service/index.mdx', 'service');
    expect(result).toEqual({ id: 'user-service' });
  });

  it('should extract resource id with versioned structure', () => {
    const result = extractResourceInfo('services/user-service/versioned/1.0.0/index.mdx', 'service');
    expect(result).toEqual({ id: 'user-service', version: '1.0.0' });
  });

  it('should extract subdomain service id', () => {
    const result = extractResourceInfo('domains/sales/subdomains/orders/services/inventory-service/index.mdx', 'service');
    expect(result).toEqual({ id: 'inventory-service' });
  });

  it('should extract subdomain service with version', () => {
    const result = extractResourceInfo(
      'domains/sales/subdomains/orders/services/inventory-service/versioned/2.1.0/index.mdx',
      'service'
    );
    expect(result).toEqual({ id: 'inventory-service', version: '2.1.0' });
  });

  it('should extract domain with subdomain', () => {
    const result = extractResourceInfo('domains/sales/subdomains/orders/index.mdx', 'domain');
    expect(result).toEqual({ id: 'sales/subdomains/orders' });
  });

  it('should extract domain with versioned structure', () => {
    const result = extractResourceInfo('domains/sales/versioned/2.1.0/index.mdx', 'domain');
    expect(result).toEqual({ id: 'sales', version: '2.1.0' });
  });

  it('should extract user id from filename', () => {
    const result = extractResourceInfo('users/john-doe.mdx', 'user');
    expect(result).toEqual({ id: 'john-doe' });
  });

  it('should extract team id from filename', () => {
    const result = extractResourceInfo('teams/platform-team.mdx', 'team');
    expect(result).toEqual({ id: 'platform-team' });
  });

  it('should extract nested container id', () => {
    const result = extractResourceInfo('domains/sales/services/order-service/containers/orders-db/index.mdx', 'container');
    expect(result).toEqual({ id: 'orders-db' });
  });

  it('should extract data product id from data-products folders', () => {
    const result = extractResourceInfo('domains/sales/data-products/order-metrics/versioned/1.0.0/index.mdx', 'dataProduct');
    expect(result).toEqual({ id: 'order-metrics', version: '1.0.0' });
  });

  it('should extract nested diagram id', () => {
    const result = extractResourceInfo('domains/sales/diagrams/order-flow/versioned/1.0.0/index.mdx', 'diagram');
    expect(result).toEqual({ id: 'order-flow', version: '1.0.0' });
  });

  it('should extract adr id', () => {
    const result = extractResourceInfo('adrs/adr-001/index.md', 'adr');
    expect(result).toEqual({ id: 'adr-001' });
  });

  it('should extract nested system id', () => {
    const result = extractResourceInfo('domains/customer/systems/customer-management-system/index.mdx', 'system');
    expect(result).toEqual({ id: 'customer-management-system' });
  });

  it('should extract versioned system id', () => {
    const result = extractResourceInfo('systems/customer-management-system/versioned/1.0.0/index.mdx', 'system');
    expect(result).toEqual({ id: 'customer-management-system', version: '1.0.0' });
  });

  it('should scan newer resource types', async () => {
    const rootDir = await fs.mkdtemp(path.join(os.tmpdir(), 'eventcatalog-linter-scanner-'));
    const files = [
      'domains/sales/agents/refund-agent/index.mdx',
      'domains/sales/data-products/order-metrics/index.mdx',
      'domains/sales/services/order-service/containers/orders-db/index.mdx',
      'domains/sales/systems/order-management-system/index.mdx',
      'domains/sales/diagrams/order-flow/index.mdx',
      'adrs/adr-001/index.md',
    ];

    await Promise.all(
      files.map(async (file) => {
        const filePath = path.join(rootDir, file);
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        await fs.writeFile(filePath, '---\nid: test\nname: Test\nversion: 1.0.0\n---\n');
      })
    );

    const catalogFiles = await scanCatalogFiles(rootDir);
    expect(catalogFiles.map((file) => file.resourceType).sort()).toEqual([
      'adr',
      'agent',
      'container',
      'dataProduct',
      'diagram',
      'system',
    ]);
  });

  it('should scan systems without treating nested resources as systems', async () => {
    const rootDir = await fs.mkdtemp(path.join(os.tmpdir(), 'eventcatalog-linter-scanner-'));
    const files = [
      'domains/customer/systems/customer-management-system/index.mdx',
      'domains/customer/systems/customer-management-system/versioned/1.0.0/index.mdx',
      'domains/customer/systems/customer-management-system/services/customer-api/index.mdx',
      'domains/customer/systems/customer-management-system/containers/customer-db/index.mdx',
    ];

    await Promise.all(
      files.map(async (file) => {
        const filePath = path.join(rootDir, file);
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        await fs.writeFile(filePath, '---\nid: test\nname: Test\nversion: 1.0.0\n---\n');
      })
    );

    const catalogFiles = await scanCatalogFiles(rootDir);
    const systemFiles = catalogFiles.filter((file) => file.resourceType === 'system');

    expect(systemFiles).toHaveLength(2);
    expect(systemFiles.map((file) => file.resourceId).sort()).toEqual([
      'customer-management-system',
      'customer-management-system',
    ]);
    expect(catalogFiles.some((file) => file.resourceType === 'service' && file.resourceId === 'customer-api')).toBe(true);
    expect(catalogFiles.some((file) => file.resourceType === 'container' && file.resourceId === 'customer-db')).toBe(true);
  });

  it('scans proposals anywhere in the catalog as proposals, and never as the domain or system they sit in', async () => {
    const rootDir = await fs.mkdtemp(path.join(os.tmpdir(), 'eventcatalog-linter-scanner-'));
    const files = [
      'proposals/graphql-gateway/index.mdx',
      'domains/ordering/index.mdx',
      'domains/ordering/proposals/split-orders/index.mdx',
      'domains/catalog/systems/search-system/index.mdx',
      'domains/catalog/systems/search-system/proposals/real-time-indexing/index.mdx',
      'domains/catalog/systems/search-system/proposals/real-time-indexing/versioned/0.1.0/index.mdx',
    ];

    await Promise.all(
      files.map(async (file) => {
        const filePath = path.join(rootDir, file);
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        await fs.writeFile(filePath, '---\nid: test\nname: Test\nversion: 1.0.0\n---\n');
      })
    );

    const catalogFiles = await scanCatalogFiles(rootDir);
    const byType = (type: string) =>
      catalogFiles
        .filter((file) => file.resourceType === type)
        .map((file) => `${file.resourceId}${file.version ? `@${file.version}` : ''}`)
        .sort();

    expect(byType('proposal')).toEqual(['graphql-gateway', 'real-time-indexing', 'real-time-indexing@0.1.0', 'split-orders']);
    expect(byType('system')).toEqual(['search-system']);
    expect(byType('domain')).toEqual(['ordering']);
  });

  it('should scan root-scoped resources inside federated catalogs', async () => {
    const rootDir = await fs.mkdtemp(path.join(os.tmpdir(), 'eventcatalog-linter-scanner-'));
    const sourceDir = 'federated/event-catalog--payments--abc123';
    const files = [
      `${sourceDir}/domains/payments/index.mdx`,
      `${sourceDir}/domains/payments/services/payment-service/index.mdx`,
      `${sourceDir}/services/fraud-service/index.mdx`,
      `${sourceDir}/teams/payments-team.mdx`,
      `${sourceDir}/users/jane-doe.mdx`,
    ];

    await Promise.all(
      files.map(async (file) => {
        const filePath = path.join(rootDir, file);
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        await fs.writeFile(filePath, '---\nid: test\nname: Test\nversion: 1.0.0\n---\n');
      })
    );

    const catalogFiles = await scanCatalogFiles(rootDir);

    expect(catalogFiles.map((file) => `${file.resourceType}:${file.resourceId}`).sort()).toEqual([
      'domain:payments',
      'service:fraud-service',
      'service:payment-service',
      'team:payments-team',
      'user:jane-doe',
    ]);
  });
});
