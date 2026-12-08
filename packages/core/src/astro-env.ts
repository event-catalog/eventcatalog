/** Environment variables EventCatalog sets for every Astro process it starts. */
export const ASTRO_ENV = {
  // Astro sends usage data (commands, config, machine details) to Astro by default: turn it off
  // for everyone using EventCatalog
  ASTRO_TELEMETRY_DISABLED: '1',
  // Astro is a dependency of EventCatalog, not of the user's catalog, so its "new version available"
  // notice asks users to upgrade something they don't install
  ASTRO_DISABLE_UPDATE_CHECK: 'true',
};
