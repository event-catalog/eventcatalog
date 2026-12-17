import { describe, expect, it } from 'vitest';
import { indexDomainsByMember, type Domain } from '../../collections/domains';

describe('indexDomainsByMember', () => {
  const sales = { id: 'sales', name: 'Sales', version: '1.0.0' };
  const orders = { id: 'orders', name: 'Orders', version: '2.0.0' };
  const member = (version: string) => ({ data: { id: 'checkout', version } });
  const domains = [
    { data: { ...sales, services: [member('1'), member('2')] } },
    { data: { ...orders, services: [member('2')], agents: [member('1')] } },
  ] as unknown as Domain[];

  it('returns each domain once in catalog order across service versions', () => {
    expect(indexDomainsByMember(domains, 'services').get('checkout')).toEqual([sales, orders]);
  });

  it('keeps agents separate from services with the same ID and skips missing agent lists', () => {
    expect(indexDomainsByMember(domains, 'agents').get('checkout')).toEqual([orders]);
  });
});
