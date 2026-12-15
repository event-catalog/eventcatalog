import type { APIRoute } from 'astro';
import { getNestedSideBarData } from '@stores/sidebar-store/state';
import { getClientNavigationData } from '@stores/sidebar-store/client-data';

const isDev = import.meta.env.DEV;

/**
 * API route that returns the sidebar navigation data as JSON.
 * This is pre-rendered in static mode to avoid embedding the data in every HTML page.
 * Browsers and CDNs cache it (see below). It's fetched with the build in its URL
 * (`withBuildId`), so each deploy fetches its own rather than a cached copy of the last one's.
 */
export const GET: APIRoute = async () => {
  // Without previous versions nothing links to: their pages bring their own entry (see getClientNavigationData)
  const sidebarData = getClientNavigationData(await getNestedSideBarData());

  return new Response(JSON.stringify(sidebarData), {
    headers: {
      'Content-Type': 'application/json',
      // In dev mode, disable caching to ensure fresh data. In production, cache for an hour (and
      // serve it stale for up to a day while refreshing): fine, as each build has its own URL.
      'Cache-Control': isDev
        ? 'no-cache, no-store, must-revalidate'
        : 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
};

// Pre-render this route in static mode so it becomes a static JSON file
// In dev mode, don't pre-render to allow dynamic updates
export const prerender = !isDev;
