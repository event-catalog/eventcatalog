import { describe, expect, it } from 'vitest';
import { InvalidIndexError, parseIndex } from '../parse-index';

const validIndex = {
  indexVersion: 1,
  source: 'acme/payments',
  commit: '4a1b7e2',
  resources: [
    {
      type: 'service',
      id: 'payment-service',
      version: '1.0.0',
      name: 'Payment Service',
      contentPath: 'services/payment-service/index.mdx',
      contentHash: 'sha256:3e63897b7cc3a92411599289d00d686f1b1fc8e336927efa46101c8943410c70',
      receives: [{ id: 'payment-requested', version: '2.0.0' }],
    },
  ],
};

describe('parseIndex', () => {
  it('parses a valid federation index', () => {
    expect(parseIndex(validIndex)).toEqual(validIndex);
  });

  it('parses generic specifications with a custom icon', () => {
    const index = {
      ...validIndex,
      resources: [
        {
          ...validIndex.resources[0],
          specifications: [
            { type: 'generic', path: 'specs/carrier.wsdl', name: 'Carrier WSDL', icon: '/icons/soap.svg' },
            { type: 'generic', path: 'specs/shipment.xsd' },
          ],
        },
      ],
    };

    expect(parseIndex(index)).toEqual(index);
  });

  it('parses channel resources and channel pointers', () => {
    const index = {
      indexVersion: 1,
      source: 'acme/payments',
      commit: '4a1b7e2',
      resources: [
        {
          type: 'channel',
          id: 'payments.events',
          version: '2.0.0',
          name: 'Payments Events',
          contentPath: 'channels/payments.events/index.mdx',
          address: 'payments.{region}.events',
          protocols: ['kafka'],
          deliveryGuarantee: 'at-least-once',
          routes: [{ id: 'payments.dead-letter' }],
          deadLetterChannel: { id: 'payments.dead-letter', version: '1.0.0' },
          parameters: {
            region: { enum: ['eu', 'us'], default: 'eu', examples: ['eu'] },
          },
        },
        {
          type: 'event',
          id: 'payment-captured',
          version: '1.0.0',
          name: 'Payment Captured',
          contentPath: 'events/payment-captured/index.mdx',
          channels: [{ id: 'payments.events', parameters: { region: 'eu' } }],
        },
      ],
    };

    expect(parseIndex(index)).toEqual(index);
  });

  it('parses a flow that references systems and channels in its steps', () => {
    const index = {
      indexVersion: 1,
      source: 'acme/payments',
      commit: '4a1b7e2',
      resources: [
        {
          type: 'flow',
          id: 'payment-flow',
          version: '1.0.0',
          name: 'Payment Flow',
          contentPath: 'flows/payment-flow/index.mdx',
          references: [
            { kind: 'system', id: 'payments-system', version: '1.0.0' },
            { kind: 'channel', id: 'payments.events', version: '2.0.0' },
          ],
        },
      ],
    };

    expect(parseIndex(index)).toEqual(index);
  });

  it('parses embedded schema content', () => {
    const index = {
      ...validIndex,
      resources: [
        {
          type: 'event',
          id: 'payment-requested',
          version: '2.0.0',
          name: 'Payment Requested',
          contentPath: 'events/payment-requested/index.mdx',
          schemas: [
            {
              path: 'schema.json',
              format: 'json-schema',
              hash: 'sha256:3e63897b7cc3a92411599289d00d686f1b1fc8e336927efa46101c8943410c70',
              content: '{"type":"object","properties":{}}',
            },
          ],
        },
      ],
    };

    expect(parseIndex(index)).toEqual(index);
  });

  it('parses edges on sends, receives, system relationships and actors', () => {
    const index = {
      ...validIndex,
      resources: [
        {
          ...validIndex.resources[0],
          sends: [{ id: 'payment-captured', edge: { label: 'charges card', description: 'Once per order' } }],
          receives: [{ id: 'payment-requested', version: '2.0.0', edge: { label: 'takes payment' } }],
        },
        {
          type: 'system',
          id: 'payment-processing',
          version: '1.0.0',
          name: 'Payment Processing',
          contentPath: 'systems/payment-processing/index.mdx',
          relationships: [
            { id: 'stripe', edge: { label: 'charges through' } },
            { id: 'fraud', label: 'screens with' },
          ],
          actors: [{ id: 'customer', edge: { label: 'pays with', description: 'At checkout' } }],
        },
      ],
    };

    expect(parseIndex(index)).toEqual(index);
  });

  it('rejects unknown keys in an edge', () => {
    const input = structuredClone(validIndex) as any;
    input.resources[0].receives = [{ id: 'payment-requested', edge: { label: 'takes payment', colour: 'red' } }];

    expect(() => parseIndex(input)).toThrow(
      new InvalidIndexError([{ path: ['resources', 0, 'receives', 0, 'edge'], message: 'Unrecognized key: "colour"' }])
    );
  });

  it('rejects an unsupported index version', () => {
    expect(() => parseIndex({ ...validIndex, indexVersion: 2 })).toThrow(
      new InvalidIndexError([{ path: ['indexVersion'], message: 'Invalid input: expected 1' }])
    );
  });

  it('reports the path to a malformed nested pointer', () => {
    const input = structuredClone(validIndex);
    input.resources[0].receives = [{ version: '2.0.0' } as { id: string; version: string }];

    expect(() => parseIndex(input)).toThrow(
      new InvalidIndexError([
        {
          path: ['resources', 0, 'receives', 0, 'id'],
          message: 'Invalid input: expected string, received undefined',
        },
      ])
    );
  });

  it('rejects a malformed content hash', () => {
    const input = structuredClone(validIndex);
    input.resources[0].contentHash = 'sha256:not-a-digest';

    expect(() => parseIndex(input)).toThrow(
      new InvalidIndexError([
        {
          path: ['resources', 0, 'contentHash'],
          message: 'Expected a full sha256 digest',
        },
      ])
    );
  });

  it('rejects unknown index fields', () => {
    expect(() => parseIndex({ ...validIndex, unexpected: true })).toThrow(
      new InvalidIndexError([{ path: [], message: 'Unrecognized key: "unexpected"' }])
    );
  });
});
