export type SkillsDecision = { ok: true; install: boolean | 'prompt' } | { ok: false; message: string };

/**
 * GitHub Actions sets CI. Treat that as non-interactive so the wizard does not
 * wait on a prompt that nothing can answer. `CI=false` and `CI=0` stay interactive
 * when the terminal is a TTY.
 */
export function isCreateInteractive(
  env: NodeJS.ProcessEnv,
  stdinIsTTY: boolean | undefined,
  stdoutIsTTY: boolean | undefined
): boolean {
  const ci = env.CI?.trim().toLowerCase();
  if (ci && ci !== '0' && ci !== 'false') return false;
  return Boolean(stdinIsTTY && stdoutIsTTY);
}

/**
 * `--skills` installs EventCatalog skills without asking. `--no-skills` skips them.
 * With neither flag, an interactive terminal asks, and a script uses false so it
 * does not hang or depend on the skills installer.
 */
export function decideInstallSkills({ argv, isInteractive }: { argv: string[]; isInteractive: boolean }): SkillsDecision {
  const skills = argv.includes('--skills');
  const noSkills = argv.includes('--no-skills');
  if (skills && noSkills) {
    return { ok: false, message: 'Pass only one of --skills or --no-skills.' };
  }
  if (noSkills) return { ok: true, install: false };
  if (skills) return { ok: true, install: true };
  if (!isInteractive) return { ok: true, install: false };
  return { ok: true, install: 'prompt' };
}
