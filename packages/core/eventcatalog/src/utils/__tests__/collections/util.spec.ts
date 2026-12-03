import type { CollectionTypes } from '@types';
import {
  createVersionedMap,
  findInMap,
  getDeprecatedDetails,
  getFolderNameFromFilePath,
  getItemsFromCollectionByIdAndSemverOrLatest,
  getPointerField,
  getResourceNoun,
  getResourceTypeLabel,
  getSpecificationCodeLanguage,
  getSpecificationMediaType,
  isArchivedVersion,
  isCurrentVersion,
  isSameVersion,
  processSpecifications,
  satisfies,
  sortStringVersions,
  versionMatches,
} from '@utils/collections/util';
import type { CollectionEntry } from 'astro:content';
import { describe, it, expect } from 'vitest';

describe('Collections - utils', () => {
  describe('satisfies', () => {
    it.each([
      [{ version: '1.0.0', range: '1.0.0', expected: true }],
      [{ version: '1.0.0', range: '^1', expected: true }],
      [{ version: '1.0.0', range: '1', expected: true }],
      [{ version: '1.0.0', range: 'v1', expected: true }],
      [{ version: '1.0.0', range: '>1', expected: false }],
      [{ version: '1', range: '1', expected: true }],
      [{ version: '1', range: '^1', expected: true }],
      [{ version: '1', range: '1.0.0', expected: true }],
      [{ version: '1', range: 'v1', expected: true }],
      [{ version: '1', range: '<1', expected: false }],
      [{ version: '2', range: 'v1', expected: false }],
      [{ version: 'v1', range: 'v1', expected: true }],
      [{ version: 'v1', range: '1', expected: true }],
      [{ version: 'v1', range: '1.0.0', expected: true }],
      [{ version: 'v1', range: '^1', expected: true }],
      [{ version: 'v1', range: '2', expected: false }],
      [{ version: 'v1', range: '>1', expected: false }],
      [{ version: 'V1', range: 'V1', expected: true }],
      [{ version: 'V2', range: 'V1', expected: false }],
      [{ version: 'V1', range: '^1.0.0', expected: true }],
      [{ version: '1.0.0-beta.1', range: '^1.0.0', expected: false }],
      [{ version: 'draft', range: 'draft', expected: true }],
    ])('should returns $expected to version as $version and range as $range', ({ expected, version, range }) => {
      expect(satisfies(version, range)).toBe(expected);
    });
  });

  describe('sortStringVersions', () => {
    it.each([
      [{ versions: ['1', '3', '2'], result: ['3', '2', '1'], latest: '3' }],
      [{ versions: ['10', '1', '2', '3'], result: ['10', '3', '2', '1'], latest: '10' }],
      [{ versions: ['V1', 'V10', 'V2'], result: ['V10', 'V2', 'V1'], latest: 'V10' }],
      [{ versions: ['1.0.1', '1.1.0', '1.0.2'], result: ['1.1.0', '1.0.2', '1.0.1'], latest: '1.1.0' }],
      [
        {
          versions: ['1.0.0-beta.1', '1.0.0'],
          result: ['1.0.0', '1.0.0-beta.1'],
          latest: '1.0.0',
        },
      ],
      [{ versions: ['a', 'c', 'b'], result: ['c', 'b', 'a'], latest: 'c' }],
      [{ versions: ['2024-10', '2024-11'], result: ['2024-11', '2024-10'], latest: '2024-11' }],
      [{ versions: [], result: [], latest: undefined }],
    ])('should returns $latest as latest version of $versions', ({ versions, result, latest }) => {
      expect(sortStringVersions(versions)).toEqual({ versions: result, latestVersion: latest });
    });
  });

  describe('versioned collection lookup', () => {
    const versions = ['V1', 'V10', 'V2'].map((version) => ({ data: { id: 'OrderPlaced', version } }));

    it('returns the latest V-prefixed integer version', () => {
      expect(getItemsFromCollectionByIdAndSemverOrLatest(versions, 'OrderPlaced')).toEqual([
        { data: { id: 'OrderPlaced', version: 'V10' } },
      ]);
    });

    it('finds an exact V-prefixed integer version', () => {
      expect(getItemsFromCollectionByIdAndSemverOrLatest(versions, 'OrderPlaced', 'V1')).toEqual([
        { data: { id: 'OrderPlaced', version: 'V1' } },
      ]);
    });

    it('orders versioned maps numerically and preserves exact lookup', () => {
      const map = createVersionedMap(versions);

      expect(map.get('OrderPlaced')?.map((item) => item.data.version)).toEqual(['V10', 'V2', 'V1']);
      expect(findInMap(map, 'OrderPlaced', 'V1')?.data.version).toBe('V1');
    });

    it('does not resolve prereleases through stable ranges', () => {
      const map = createVersionedMap([{ data: { id: 'OrderPlaced', version: '1.0.0-beta.1' } }]);

      expect(findInMap(map, 'OrderPlaced', '^1.0.0')).toBeUndefined();
      expect(versionMatches('1.0.0-beta.1', '^1.0.0')).toBe(false);
    });

    it('preserves exact custom string lookups', () => {
      const customVersions = [
        { data: { id: 'OrderPlaced', version: 'draft' } },
        { data: { id: 'OrderPlaced', version: 'release' } },
      ];

      expect(getItemsFromCollectionByIdAndSemverOrLatest(customVersions, 'OrderPlaced', 'draft')).toEqual([
        { data: { id: 'OrderPlaced', version: 'draft' } },
      ]);
    });
  });

  describe('isSameVersion', () => {
    it.each([
      [{ versions: ['1', '2'], result: false }],
      [{ versions: ['1', '1'], result: true }],
      [{ versions: ['2.0.0', '1.1.0'], result: false }],
      [{ versions: ['2.0.0', '2.0.0'], result: true }],
      [{ versions: ['a', 'b'], result: false }],
      [{ versions: ['a', 'a'], result: true }],
      [{ versions: ['1.0.0', undefined], result: false }],
    ])('should returns $result when versions is $versions', ({ versions, result }) => {
      expect(isSameVersion(versions[0], versions[1])).toBe(result);
    });
  });

  describe('getDeprecatedDetails', () => {
    it('returns false when deprecated is false', () => {
      const result = getDeprecatedDetails({ data: { deprecated: false } } as unknown as CollectionEntry<CollectionTypes>);
      expect(result).toEqual({ hasDeprecated: false, isMarkedAsDeprecated: false, message: '', deprecatedDate: '' });
    });

    it('returns true when deprecated is true (boolean)', () => {
      const result = getDeprecatedDetails({ data: { deprecated: true } } as unknown as CollectionEntry<CollectionTypes>);
      expect(result).toEqual({ hasDeprecated: true, isMarkedAsDeprecated: true, message: '', deprecatedDate: '' });
    });

    it('returns true when deprecated is true (object)', () => {
      const result = getDeprecatedDetails({
        data: { deprecated: { date: '2021-01-01', message: 'This is a test message' } },
      } as unknown as CollectionEntry<CollectionTypes>);
      expect(result).toEqual({
        hasDeprecated: true,
        isMarkedAsDeprecated: true,
        message: 'This is a test message',
        deprecatedDate: 'January 1, 2021',
      });
    });
  });

  describe('processSpecifications', () => {
    it('preserves headers in array specification format', () => {
      const result = processSpecifications([
        {
          type: 'asyncapi',
          path: 'https://example.com/asyncapi.yaml',
          headers: {
            Authorization: 'Bearer ${TOKEN}',
          },
        },
      ]);

      expect(result).toEqual([
        {
          type: 'asyncapi',
          path: 'https://example.com/asyncapi.yaml',
          name: 'AsyncAPI',
          filename: 'asyncapi.yaml',
          filenameWithoutExtension: 'asyncapi',
          headers: {
            Authorization: 'Bearer ${TOKEN}',
          },
        },
      ]);
    });

    it.each([
      { path: 'asyncapi.yml', filename: 'asyncapi.yml', filenameWithoutExtension: 'asyncapi' },
      { path: './specs/openapi.v2.json', filename: 'openapi.v2.json', filenameWithoutExtension: 'openapi.v2' },
      { path: 'specs\\asyncapi.yml', filename: 'asyncapi.yml', filenameWithoutExtension: 'asyncapi' },
      { path: 'specs/schema', filename: 'schema', filenameWithoutExtension: 'schema' },
      { path: 'specs/.asyncapi', filename: '.asyncapi', filenameWithoutExtension: '.asyncapi' },
    ])('gets the filename of $path', ({ path, filename, filenameWithoutExtension }) => {
      expect(processSpecifications([{ type: 'asyncapi', path }])).toEqual([
        { type: 'asyncapi', path, name: 'AsyncAPI', filename, filenameWithoutExtension },
      ]);
    });

    it('keeps the icon of a generic specification and names it "Specification" by default', () => {
      expect(processSpecifications([{ type: 'generic', path: 'specs/carrier.wsdl', icon: '/icons/soap.svg' }])).toEqual([
        {
          type: 'generic',
          path: 'specs/carrier.wsdl',
          name: 'Specification',
          icon: '/icons/soap.svg',
          filename: 'carrier.wsdl',
          filenameWithoutExtension: 'carrier',
        },
      ]);
    });
  });

  describe('getSpecificationMediaType', () => {
    it.each([
      { type: 'graphql', filename: 'schema.graphql', mediaType: 'application/graphql' },
      { type: 'openapi', filename: 'openapi.json', mediaType: 'application/json' },
      { type: 'asyncapi', filename: 'asyncapi.yml', mediaType: 'application/yaml' },
      { type: 'generic', filename: 'carrier.wsdl', mediaType: 'application/xml' },
      { type: 'generic', filename: 'transform.xslt', mediaType: 'application/xml' },
      { type: 'generic', filename: 'contract.txt', mediaType: 'text/plain' },
    ] as const)('serves $filename ($type) as $mediaType', ({ type, filename, mediaType }) => {
      expect(getSpecificationMediaType({ type, filename })).toBe(mediaType);
    });
  });

  describe('getSpecificationCodeLanguage', () => {
    it.each([
      { filename: 'ledger.json', language: 'json' },
      { filename: 'sla.yaml', language: 'yaml' },
      { filename: 'sla.YML', language: 'yaml' },
      { filename: 'orders.xml', language: 'xml' },
      { filename: 'shipment.xsd', language: 'xml' },
      { filename: 'carrier.wsdl', language: 'xml' },
      { filename: 'transform.xslt', language: 'xml' },
      { filename: 'https://example.com/specs/carrier.wsdl?token=abc', language: 'xml' },
      { filename: 'contract.txt', language: 'text' },
      { filename: 'CONTRACT', language: 'text' },
    ])('highlights $filename as $language', ({ filename, language }) => {
      expect(getSpecificationCodeLanguage(filename)).toBe(language);
    });
  });

  describe('getFolderNameFromFilePath', () => {
    it.each([
      { filePath: 'domains/Orders/services/InventoryService/index.mdx', folder: 'InventoryService' },
      { filePath: 'domains\\Orders\\services\\InventoryService\\index.mdx', folder: 'InventoryService' },
      { filePath: '/catalog/events/OrderPlaced/versioned/0.0.1/index.mdx', folder: '0.0.1' },
    ])('gets the folder of $filePath', ({ filePath, folder }) => {
      expect(getFolderNameFromFilePath(filePath)).toBe(folder);
    });
  });

  describe('isArchivedVersion and isCurrentVersion', () => {
    it.each([
      { filePath: 'services/Orders/versioned/1.0.0/index.mdx', archived: true },
      { filePath: 'domains\\Orders\\services\\Inventory\\versioned\\1.0.0\\index.mdx', archived: true },
      { filePath: 'domains/Orders/versioned/1.0.0/entities/Order/index.mdx', archived: true },
      { filePath: 'services/Orders/index.mdx', archived: false },
      { filePath: 'services/unversioned-api/index.mdx', archived: false },
      { filePath: 'services/versioned-api/index.mdx', archived: false },
      { filePath: 'services/Orders/versioned.mdx', archived: false },
      { filePath: undefined, archived: false },
    ])('treats $filePath as archived: $archived', ({ filePath, archived }) => {
      expect(isArchivedVersion(filePath)).toBe(archived);
      expect(isCurrentVersion({ filePath })).toBe(!archived);
    });
  });

  describe('versionMatches', () => {
    describe('should_match_exact_versions', () => {
      it('matches when version equals rangePattern exactly', () => {
        expect(versionMatches('1.0.0', '1.0.0')).toBe(true);
        expect(versionMatches('2.5.3', '2.5.3')).toBe(true);
        expect(versionMatches('0.0.1', '0.0.1')).toBe(true);
      });
    });

    describe('should_match_when_range_has_caret_and_version_satisfies', () => {
      it('matches version 1.2.3 with rangePattern ^1.0.0', () => {
        expect(versionMatches('1.2.3', '^1.0.0')).toBe(true);
      });

      it('matches version 1.0.0 with rangePattern ^1.0.0', () => {
        expect(versionMatches('1.0.0', '^1.0.0')).toBe(true);
      });

      it('matches version 1.9.9 with rangePattern ^1.0.0', () => {
        expect(versionMatches('1.9.9', '^1.0.0')).toBe(true);
      });
    });

    describe('should_match_when_range_has_tilde_and_version_satisfies', () => {
      it('matches version 1.2.5 with rangePattern ~1.2.0', () => {
        expect(versionMatches('1.2.5', '~1.2.0')).toBe(true);
      });

      it('matches version 1.2.0 with rangePattern ~1.2.0', () => {
        expect(versionMatches('1.2.0', '~1.2.0')).toBe(true);
      });

      it('does not match version 1.3.0 with rangePattern ~1.2.0', () => {
        expect(versionMatches('1.3.0', '~1.2.0')).toBe(false);
      });
    });

    describe('should_not_match_when_version_does_not_satisfy_range', () => {
      it('does not match version 1.0.0 with rangePattern ^2.0.0', () => {
        expect(versionMatches('1.0.0', '^2.0.0')).toBe(false);
      });

      it('does not match version 3.0.0 with rangePattern ^2.0.0', () => {
        expect(versionMatches('3.0.0', '^2.0.0')).toBe(false);
      });

      it('does not match version 0.9.9 with rangePattern ^1.0.0', () => {
        expect(versionMatches('0.9.9', '^1.0.0')).toBe(false);
      });
    });

    describe('should_handle_complex_semver_ranges', () => {
      it('matches version 1.5.0 with rangePattern >=1.0.0 <2.0.0', () => {
        expect(versionMatches('1.5.0', '>=1.0.0 <2.0.0')).toBe(true);
      });

      it('matches version 1.0.0 with rangePattern >=1.0.0 <2.0.0', () => {
        expect(versionMatches('1.0.0', '>=1.0.0 <2.0.0')).toBe(true);
      });

      it('does not match version 2.0.0 with rangePattern >=1.0.0 <2.0.0', () => {
        expect(versionMatches('2.0.0', '>=1.0.0 <2.0.0')).toBe(false);
      });

      it('does not match version 0.9.9 with rangePattern >=1.0.0 <2.0.0', () => {
        expect(versionMatches('0.9.9', '>=1.0.0 <2.0.0')).toBe(false);
      });
    });

    describe('should_return_false_when_version_is_invalid_semver', () => {
      it('returns false for invalid version with valid rangePattern', () => {
        expect(versionMatches('not-a-version', '^1.0.0')).toBe(false);
      });

      it('returns false for invalid version with exact rangePattern', () => {
        expect(versionMatches('invalid', '1.0.0')).toBe(false);
      });
    });

    describe('should_handle_latest_keyword', () => {
      it('matches any version when rangePattern is latest', () => {
        expect(versionMatches('1.0.0', 'latest')).toBe(true);
        expect(versionMatches('2.5.3', 'latest')).toBe(true);
        expect(versionMatches('0.0.1', 'latest')).toBe(true);
        expect(versionMatches('99.99.99', 'latest')).toBe(true);
      });
    });

    describe('should_match_when_range_has_single_x_pattern', () => {
      it('matches versions with major version 1 against rangePattern 1.x', () => {
        expect(versionMatches('1.0.0', '1.x')).toBe(true);
        expect(versionMatches('1.2.3', '1.x')).toBe(true);
        expect(versionMatches('1.99.99', '1.x')).toBe(true);
      });

      it('does not match versions with different major version', () => {
        expect(versionMatches('2.0.0', '1.x')).toBe(false);
        expect(versionMatches('0.9.9', '1.x')).toBe(false);
      });
    });

    describe('should_match_when_range_has_double_x_pattern', () => {
      it('matches versions with major.minor 1.2 against rangePattern 1.2.x', () => {
        expect(versionMatches('1.2.0', '1.2.x')).toBe(true);
        expect(versionMatches('1.2.5', '1.2.x')).toBe(true);
        expect(versionMatches('1.2.99', '1.2.x')).toBe(true);
      });

      it('does not match versions with different major.minor', () => {
        expect(versionMatches('1.3.0', '1.2.x')).toBe(false);
        expect(versionMatches('2.2.0', '1.2.x')).toBe(false);
      });
    });

    describe('should_not_match_when_x_pattern_differs', () => {
      it('does not match when major version differs', () => {
        expect(versionMatches('1.0.0', '2.x')).toBe(false);
        expect(versionMatches('3.0.0', '2.x')).toBe(false);
      });
    });

    describe('should_not_match_when_prefix_matches_but_boundary_incorrect', () => {
      it('does not match 1.20.0 with rangePattern 1.2.x', () => {
        expect(versionMatches('1.20.0', '1.2.x')).toBe(false);
      });

      it('does not match 10.0.0 with rangePattern 1.x', () => {
        expect(versionMatches('10.0.0', '1.x')).toBe(false);
      });
    });

    describe('should_handle_x_at_major_version', () => {
      it('matches version 2.0.0 with rangePattern 2.x', () => {
        expect(versionMatches('2.0.0', '2.x')).toBe(true);
        expect(versionMatches('2.1.0', '2.x')).toBe(true);
        expect(versionMatches('2.99.99', '2.x')).toBe(true);
      });
    });
  });

  describe('getResourceTypeLabel', () => {
    it('converts a plural collection name to a capitalized singular label', () => {
      expect(getResourceTypeLabel('services')).toBe('Service');
      expect(getResourceTypeLabel('events')).toBe('Event');
      expect(getResourceTypeLabel('commands')).toBe('Command');
      expect(getResourceTypeLabel('queries')).toBe('Query');
      expect(getResourceTypeLabel('domains')).toBe('Domain');
    });

    it('converts hyphenated collection names to title-cased words', () => {
      expect(getResourceTypeLabel('data-products')).toBe('Data Product');
    });

    it('title-cases the raw collection name when not found in collectionToResourceMap', () => {
      expect(getResourceTypeLabel('unknown-collection')).toBe('Unknown Collection');
    });
  });

  describe('getResourceNoun', () => {
    it('names a resource in a collection as a lowercase singular noun', () => {
      expect(getResourceNoun('services')).toBe('service');
      expect(getResourceNoun('queries')).toBe('query');
      expect(getResourceNoun('entities')).toBe('entity');
      expect(getResourceNoun('data-products')).toBe('data product');
    });

    it('calls an ADR an architecture decision', () => {
      expect(getResourceNoun('adrs')).toBe('architecture decision');
    });

    it('uses the collection name when it is not a known collection', () => {
      expect(getResourceNoun('unknown-collection')).toBe('unknown collection');
    });
  });

  describe('getPointerField', () => {
    it('returns "outputs" for data-products when direction is "sends"', () => {
      expect(getPointerField('data-products', 'sends')).toBe('outputs');
    });

    it('returns "inputs" for data-products when direction is "receives"', () => {
      expect(getPointerField('data-products', 'receives')).toBe('inputs');
    });

    it('returns "sends" for services when direction is "sends"', () => {
      expect(getPointerField('services', 'sends')).toBe('sends');
    });

    it('returns "receives" for services when direction is "receives"', () => {
      expect(getPointerField('services', 'receives')).toBe('receives');
    });

    it('returns the direction as-is for domains', () => {
      expect(getPointerField('domains', 'sends')).toBe('sends');
      expect(getPointerField('domains', 'receives')).toBe('receives');
    });
  });
});
