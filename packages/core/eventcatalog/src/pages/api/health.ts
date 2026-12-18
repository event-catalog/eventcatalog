import type { APIRoute } from 'astro';
import { isSSR } from '@utils/feature';

/**
 * Health check for load balancers and container orchestrators (Kubernetes liveness and readiness
 * probes, ECS and ALB target group checks), so they don't have to render a page to know the catalog is up.
 * It answers 200 with `{"status":"ok"}` and is reachable without signing in (see the auth middleware).
 * In server mode it's answered on every request; in a static build it's written out as a file.
 */
const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };

export const GET: APIRoute = () => new Response(JSON.stringify({ status: 'ok' }), { status: 200, headers });

// Some load balancers check health with HEAD requests
export const HEAD: APIRoute = () => new Response(null, { status: 200, headers });

export const prerender = !isSSR();
