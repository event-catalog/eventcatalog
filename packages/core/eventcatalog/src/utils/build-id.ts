/**
 * A URL for data that's cached between visits (e.g. the sidebar data), with the build it's
 * from: each deploy asks for its own data instead of being served a cached copy from before.
 *
 * Kept out of `@utils/url-builder` on purpose: the build changes with every build, so whatever
 * client code holds it is renamed on every deploy. Only import it where it's needed (the
 * sidebar and search data fetches), so the rest of the client stays cached between deploys.
 */
export const withBuildId = (url: string) => {
  // Guarded like __EC_TRAILING_SLASH__ in url-builder, in case Vite's `define` didn't run
  const buildId = typeof __EC_BUILD_ID__ !== 'undefined' ? __EC_BUILD_ID__ : undefined;
  if (!buildId) return url;
  return `${url}${url.includes('?') ? '&' : '?'}v=${encodeURIComponent(buildId)}`;
};
