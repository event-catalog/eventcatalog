import type { MiddlewareHandler } from 'astro';
import { authMiddleware, getRoutePath, shouldRedirectForbiddenResponse } from './middleware-auth.ts';
import { sequence } from 'astro:middleware';
import { importCatalogModule } from '@utils/catalog-modules';
import { isSSR } from '@utils/feature';
import { buildUrl } from '@utils/url-builder';
import { markdownNegotiationMiddleware } from '../../markdown-negotiation/middleware.ts';

// Try to load customer's custom RBAC middleware
let customerRbacMiddleware: MiddlewareHandler | null = null;

try {
  const customerMiddleware = await importCatalogModule('middleware.ts');
  customerRbacMiddleware = customerMiddleware.rbacMiddleware;

  if (!isSSR()) {
    // Tell user they need to build in SSR mode
    console.log(
      '🔴 Found custom middleware.ts file. To use RBAC, you need to build in SSR mode, by setting output: "server" in your eventcatalog.config.js file.'
    );
  } else {
    console.log('✅ Loaded custom RBAC middleware');
  }
} catch (error) {
  // Just silently fail, we don't want to block the app
}

const errorHandlingMiddleware: MiddlewareHandler = async (context, next) => {
  const response = await next();

  if (response.status === 403 && shouldRedirectForbiddenResponse(getRoutePath(context.url.pathname))) {
    const params = new URLSearchParams({
      path: context.url.pathname,
      returnTo: context.url.pathname + context.url.search,
    });

    return context.redirect(`${buildUrl('/unauthorized')}?${params.toString()}`);
  }

  return response;
};

const middlewareChain = customerRbacMiddleware
  ? [errorHandlingMiddleware, authMiddleware, customerRbacMiddleware, markdownNegotiationMiddleware]
  : [errorHandlingMiddleware, authMiddleware, markdownNegotiationMiddleware];

export const onRequest = isSSR() ? sequence(...middlewareChain) : undefined;
