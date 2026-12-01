import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { Config } from '../eventcatalog.config';
import { collectSearchRecords, markdownToSearchText } from '../search-indexer';

const config = {
  title: 'Test catalog',
  tagline: false,
  organizationName: 'EventCatalog',
  homepageLink: 'https://eventcatalog.dev',
  editUrl: '',
  docs: { sidebar: {} },
} as Config;

let tempDirs: string[] = [];

const createTempCatalog = async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'eventcatalog-search-'));
  tempDirs.push(dir);
  return dir;
};

afterEach(async () => {
  await Promise.all(tempDirs.map((dir) => fs.rm(dir, { recursive: true, force: true })));
  tempDirs = [];
});

describe('markdownToSearchText', () => {
  it('extracts useful prose from Markdown and MDX without rendering components', () => {
    const text = markdownToSearchText(`
import Thing from './Thing.astro';

# Order Processing

<Tile title="Order support" description="Troubleshoot order failures" />

Read [[service|OrdersService]] and [the guide](/docs/custom/guide).
`);

    expect(text).toContain('Order Processing');
    expect(text).toContain('Order support');
    expect(text).toContain('Troubleshoot order failures');
    expect(text).toContain('OrdersService');
    expect(text).toContain('the guide');
    expect(text).not.toContain('import Thing');
  });
});

describe('collectSearchRecords', () => {
  it('ignores current Astro metadata and legacy copied catalogs', async () => {
    const projectDir = await createTempCatalog();
    for (const directory of ['.astro', '.eventcatalog-core']) {
      const resourceDirectory = path.join(projectDir, directory, 'services', 'CachedService');
      await fs.mkdir(resourceDirectory, { recursive: true });
      await fs.writeFile(
        path.join(resourceDirectory, 'index.md'),
        '---\nid: CachedService\nname: Cached\nversion: 1.0.0\n---\nCached content'
      );
    }

    expect(await collectSearchRecords({ projectDir, config })).toEqual([]);
  });
  it('indexes resource pages from source Markdown', async () => {
    const projectDir = await createTempCatalog();
    await fs.mkdir(path.join(projectDir, 'services', 'OrdersService'), { recursive: true });
    await fs.writeFile(
      path.join(projectDir, 'services', 'OrdersService', 'index.mdx'),
      `---
id: OrdersService
name: Orders Service
version: 1.0.0
summary: Handles customer orders.
owners:
  - platform
---

Creates and tracks customer orders.
`
    );

    const records = await collectSearchRecords({ projectDir, config });

    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      url: '/docs/services/OrdersService/1.0.0',
      title: 'Orders Service',
      type: 'Service',
      collection: 'services',
      id: 'OrdersService',
      version: '1.0.0',
      summary: 'Handles customer orders.',
    });
    expect(records[0].content).toContain('Creates and tracks customer orders');
    expect(records[0].content).toContain('platform');
  });

  it('indexes a proposal that sits inside a domain folder as a proposal', async () => {
    const projectDir = await createTempCatalog();
    const proposalDir = path.join(projectDir, 'domains', 'Ordering', 'proposals', 'split-orders');
    await fs.mkdir(proposalDir, { recursive: true });
    await fs.writeFile(
      path.join(proposalDir, 'index.mdx'),
      `---
id: split-orders
name: Split orders across warehouses
version: 0.1.0
status: in-review
summary: Fulfil one order from more than one warehouse.
---

Split an order into shipments.
`
    );

    const records = await collectSearchRecords({ projectDir, config });

    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      url: '/docs/proposals/split-orders/0.1.0',
      title: 'Split orders across warehouses',
      type: 'Proposal',
      collection: 'proposals',
      id: 'split-orders',
      version: '0.1.0',
    });
  });

  it('does not index draft resources when draft is configured with a message', async () => {
    const projectDir = await createTempCatalog();
    await fs.mkdir(path.join(projectDir, 'services', 'DraftService'), { recursive: true });
    await fs.writeFile(
      path.join(projectDir, 'services', 'DraftService', 'index.mdx'),
      `---
id: DraftService
name: Draft Service
version: 1.0.0
draft:
  message: Not ready yet.
---

This should not be searchable.
`
    );

    const records = await collectSearchRecords({ projectDir, config });

    expect(records).toHaveLength(0);
  });

  it('indexes custom docs under /docs/custom', async () => {
    const projectDir = await createTempCatalog();
    await fs.mkdir(path.join(projectDir, 'docs', 'runbooks'), { recursive: true });
    await fs.writeFile(
      path.join(projectDir, 'docs', 'runbooks', 'orders.mdx'),
      `---
title: Orders Runbook
summary: Operational guide for orders.
---

Restart the order processor when the queue stalls.
`
    );

    const records = await collectSearchRecords({ projectDir, config });

    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      url: '/docs/custom/runbooks/orders',
      title: 'Orders Runbook',
      type: 'Custom Doc',
      collection: 'custom-docs',
      id: 'runbooks/orders',
    });
  });

  it('indexes resource docs against their owning resource URL space', async () => {
    const projectDir = await createTempCatalog();
    await fs.mkdir(path.join(projectDir, 'domains', 'Commerce', 'docs', 'adrs'), { recursive: true });
    await fs.writeFile(
      path.join(projectDir, 'domains', 'Commerce', 'index.mdx'),
      `---
id: Commerce
name: Commerce
version: 2.0.0
summary: Commerce domain.
---

Commerce overview.
`
    );
    await fs.writeFile(
      path.join(projectDir, 'domains', 'Commerce', 'docs', 'adrs', '01-events.md'),
      `---
title: Use Events
summary: Why the domain uses events.
---

Events decouple services.
`
    );

    const records = await collectSearchRecords({ projectDir, config });
    const doc = records.find((record) => record.type === 'Resource Doc');

    expect(doc).toMatchObject({
      url: '/docs/domains/Commerce/2.0.0/adrs/events',
      title: 'Use Events',
      type: 'Resource Doc',
      collection: 'adrs',
      id: 'events',
      version: '2.0.0',
    });
  });

  it('indexes resource docs under versioned resource folders with the versioned URL', async () => {
    const projectDir = await createTempCatalog();
    await fs.mkdir(path.join(projectDir, 'events', 'OrderCreated', 'versioned', '1.2.0', 'docs', 'guides'), { recursive: true });
    await fs.writeFile(
      path.join(projectDir, 'events', 'OrderCreated', 'versioned', '1.2.0', 'index.mdx'),
      `---
id: OrderCreated
name: Order Created
version: 1.2.0
summary: Published when an order is created.
---

Order created overview.
`
    );
    await fs.writeFile(
      path.join(projectDir, 'events', 'OrderCreated', 'versioned', '1.2.0', 'docs', 'guides', '01-consuming.md'),
      `---
title: Consuming Order Created
---

Use this event to trigger fulfilment.
`
    );

    const records = await collectSearchRecords({ projectDir, config });
    const doc = records.find((record) => record.type === 'Resource Doc');

    expect(doc).toMatchObject({
      url: '/docs/events/OrderCreated/1.2.0/guides/consuming',
      title: 'Consuming Order Created',
      type: 'Resource Doc',
      collection: 'guides',
      id: 'consuming',
      version: '1.2.0',
    });
  });

  it('indexes ubiquitous language terms and links to the domain language explorer', async () => {
    const projectDir = await createTempCatalog();
    await fs.mkdir(path.join(projectDir, 'domains', 'Warehouse'), { recursive: true });
    await fs.writeFile(
      path.join(projectDir, 'domains', 'Warehouse', 'index.mdx'),
      `---
id: Warehouse
name: Warehouse
version: 1.0.0
---

Warehouse overview.
`
    );
    await fs.writeFile(
      path.join(projectDir, 'domains', 'Warehouse', 'ubiquitous-language.mdx'),
      `---
dictionary:
  - id: Incoterm
    name: Incoterm
    summary: Defines shipping responsibilities between buyers and sellers.
    description: International commercial terms used by the warehouse team.
    icon: Mail
---
`
    );

    const records = await collectSearchRecords({ projectDir, config });
    const language = records.find((record) => record.type === 'Language');

    expect(language).toMatchObject({
      url: '/docs/domains/Warehouse/language',
      title: 'Warehouse ubiquitous language',
      type: 'Language',
      collection: 'language',
      id: 'Warehouse',
      version: '1.0.0',
    });
    expect(language?.content).toContain('Incoterm');
    expect(language?.content).toContain('Defines shipping responsibilities between buyers and sellers.');
    expect(language?.content).toContain('International commercial terms used by the warehouse team.');
    expect(language?.content).not.toContain('Mail');
  });
});
