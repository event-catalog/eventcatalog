import { describe, expect, it } from 'vitest';
import { getIcon, getIconSvg, withBadgeIcons } from '@utils/badges';

describe('getIconSvg', () => {
  it('renders a Heroicon badge icon as SVG markup, for the discover table to draw', () => {
    const svg = getIconSvg('BoltIcon');
    expect(svg).toMatch(/^<svg/);
    expect(svg).toContain('aria-hidden="true"');
    expect(svg).toContain('stroke="currentColor"');
  });

  it('renders a protocol badge icon too', () => {
    expect(getIconSvg('amqp')).toContain('<svg');
  });

  it('gives nothing for an icon it does not know', () => {
    expect(getIconSvg('NotAnIcon')).toBeUndefined();
  });
});

describe('withBadgeIcons', () => {
  it('swaps a badge icon name for the component that draws it, keeping the rest of the badge', () => {
    const [badge] = withBadgeIcons([{ content: 'Core', icon: 'BoltIcon', backgroundColor: 'blue' }]);
    expect(badge.content).toBe('Core');
    expect(badge.backgroundColor).toBe('blue');
    expect(badge.icon).toBe(getIcon('BoltIcon'));
    expect(badge.icon).not.toBeNull();
  });

  it('resolves protocol icons too', () => {
    const [badge] = withBadgeIcons([{ content: 'Kafka', icon: 'kafka' }]);
    expect(typeof badge.icon).toBe('function');
  });

  it('leaves a badge without an icon, or with one it does not know, without an icon', () => {
    const badges = withBadgeIcons([{ content: 'Plain' }, { content: 'Unknown', icon: 'NotAnIcon' }]);
    expect(badges.map((b) => b.icon)).toEqual([null, null]);
  });

  it('gives no badges when there are none', () => {
    expect(withBadgeIcons(undefined)).toEqual([]);
  });
});
