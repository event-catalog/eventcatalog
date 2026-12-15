import { describe, expect, it } from 'vitest';
import { decideInstallSkills, isCreateInteractive } from '../helpers/skills-choice';

describe('isCreateInteractive', () => {
  it('is interactive on a TTY when CI is unset', () => {
    expect(isCreateInteractive({}, true, true)).toBe(true);
  });

  it('is not interactive without a TTY', () => {
    expect(isCreateInteractive({}, false, true)).toBe(false);
    expect(isCreateInteractive({}, true, false)).toBe(false);
  });

  it('is not interactive when CI is set, even on a TTY', () => {
    expect(isCreateInteractive({ CI: 'true' }, true, true)).toBe(false);
    expect(isCreateInteractive({ CI: '1' }, true, true)).toBe(false);
  });

  it('stays interactive when CI is false or 0 and the terminal is a TTY', () => {
    expect(isCreateInteractive({ CI: 'false' }, true, true)).toBe(true);
    expect(isCreateInteractive({ CI: '0' }, true, true)).toBe(true);
  });
});

describe('decideInstallSkills', () => {
  it('asks on an interactive terminal when no flag is passed', () => {
    expect(decideInstallSkills({ argv: ['node', 'create-catalog', 'my-catalog'], isInteractive: true })).toEqual({
      ok: true,
      install: 'prompt',
    });
  });

  it('skips skills without asking when the terminal is not interactive', () => {
    expect(decideInstallSkills({ argv: ['node', 'create-catalog', 'my-catalog'], isInteractive: false })).toEqual({
      ok: true,
      install: false,
    });
  });

  it('installs skills when --skills is passed', () => {
    expect(decideInstallSkills({ argv: ['node', 'create-catalog', 'my-catalog', '--skills'], isInteractive: false })).toEqual({
      ok: true,
      install: true,
    });
  });

  it('skips skills when --no-skills is passed, even on an interactive terminal', () => {
    expect(decideInstallSkills({ argv: ['node', 'create-catalog', 'my-catalog', '--no-skills'], isInteractive: true })).toEqual({
      ok: true,
      install: false,
    });
  });

  it('rejects passing both skills flags', () => {
    expect(
      decideInstallSkills({ argv: ['node', 'create-catalog', 'my-catalog', '--skills', '--no-skills'], isInteractive: true })
    ).toEqual({
      ok: false,
      message: 'Pass only one of --skills or --no-skills.',
    });
  });
});
