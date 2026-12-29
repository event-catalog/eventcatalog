import { defineConfig } from '@utils/auth-astro/config';
import GitHub from '@auth/core/providers/github';
import Okta from '@auth/core/providers/okta';
import type { Account, Profile, User, Session } from '@auth/core/types';
import { isAuthEnabled, isSSR } from '@utils/feature';
import { importCatalogModule } from '@utils/catalog-modules';
import { buildUrl } from '@utils/url-builder';
import Google from '@auth/core/providers/google';
import Auth0 from '@auth/core/providers/auth0';
import Entra from '@auth/core/providers/microsoft-entra-id';
import jwt from 'jsonwebtoken';
import { createOidcProvider, getOidcGroupsAndRoles, getOidcProviderName, OIDC_PROVIDER_ID } from '@features/auth/oidc';

// Need to try and read the eventcatalog.auth.js file and get the auth providers from there
const getAuthProviders = async () => {
  try {
    const config = await importCatalogModule('eventcatalog.auth.js');
    const authConfig = config.default;

    const providers = [];

    // GitHub provider
    if (authConfig.providers?.github) {
      const githubConfig = authConfig.providers.github;
      // GitHub sends an RFC 9207 `iss` parameter on OAuth callbacks. Pin the issuer,
      // including for GitHub Enterprise base URLs, so validation works.
      const githubBaseUrl = githubConfig?.enterprise?.baseUrl ?? 'https://github.com';
      providers.push(
        GitHub({
          issuer: `${githubBaseUrl}/login/oauth`,
          ...githubConfig,
        })
      );
      console.log('✅ GitHub provider configured');
    }

    // Google provider
    if (authConfig.providers?.google) {
      const googleConfig = authConfig.providers.google;
      providers.push(
        Google({
          ...googleConfig,
        })
      );
      console.log('✅ Google provider configured');
    }

    // Okta provider
    if (authConfig.providers?.okta) {
      const oktaConfig = authConfig.providers.okta;
      providers.push(
        Okta({
          authorization: {
            params: {
              scope: 'openid email profile groups',
            },
          },
          ...oktaConfig,
        })
      );
      console.log('✅ Okta provider configured');
    }

    // Auth0 provider
    if (authConfig.providers?.auth0) {
      const auth0Config = authConfig.providers.auth0;
      providers.push(
        Auth0({
          authorization: {
            params: {
              scope: 'openid email profile groups',
            },
          },
          ...auth0Config,
        })
      );
      console.log('✅ Auth0 provider configured');
    }

    if (authConfig.providers?.entra) {
      const entraConfig = authConfig.providers.entra;
      providers.push(
        Entra({
          authorization: {
            params: {
              scope: 'openid profile email',
            },
          },
          ...entraConfig,
        })
      );
      console.log('✅ Microsoft Entra ID provider configured');
    }

    // Any other OpenID Connect provider (JumpCloud, Keycloak, ...)
    if (authConfig.providers?.oidc) {
      providers.push(createOidcProvider(authConfig.providers.oidc));
      console.log(`✅ OpenID Connect provider configured (${getOidcProviderName(authConfig.providers.oidc)})`);
    }

    if (providers.length === 0) {
      console.warn('⚠️ No auth providers configured');
    }

    return providers;
  } catch (error) {
    console.error('❌ Failed to load the auth providers from eventcatalog.auth.js:', error);
    return [];
  }
};

const getAuthConfig = async () => {
  // If auth is disabled or we are not in SSR, return an empty config
  if (!isAuthEnabled() || !isSSR()) {
    return {
      providers: [],
    };
  }
  try {
    const config = await importCatalogModule('eventcatalog.auth.js');
    const authConfig = config.default;

    // If custom auth config is specified (Enterprise feature)
    if (authConfig?.customAuthConfig) {
      try {
        const customConfig = await importCatalogModule(authConfig.customAuthConfig);
        return customConfig.default;
      } catch (error) {
        console.error('❌ Failed to load custom auth config:', error);
        // Fall back to managed config
      }
    }

    // Return managed auth config
    const providers = await getAuthProviders();

    return {
      trustHost: true,
      providers,
      callbacks: {
        async signIn({ user, account, profile }: { user: User; account: Account | null; profile?: Profile }) {
          // Just allow everyone who can authenticate with the provider
          return true;
        },
        async jwt({ token, account, profile }: { token: any; account: Account | null; profile?: Profile }) {
          // Persist provider info in JWT
          if (account && profile) {
            token.provider = account.provider;
            token.login = (profile as any).login || (profile as any).preferred_username;

            // Handle groups from different providers
            if (account.provider === 'microsoft-entra-id') {
              token.groups = (profile as any).roles || (profile as any).groups || [];
            } else if (account.provider === 'okta') {
              // For Okta, try profile first, then decode access token
              token.groups = (profile as any).groups || [];
              token.roles = (profile as any).roles || [];

              // If no groups in profile, decode the access token
              if ((!token.groups || token.groups.length === 0) && account.access_token) {
                try {
                  // Import jwt at the top of your file if not already imported
                  const decodedAccessToken = jwt.decode(account.access_token);

                  if (decodedAccessToken && typeof decodedAccessToken === 'object') {
                    token.groups = (decodedAccessToken as any).groups || [];
                    token.roles = (decodedAccessToken as any).roles || [];
                  }
                } catch (error) {
                  console.error('🔍 Error decoding Okta access token:', error);
                }
              }
            } else if (account.provider === 'auth0') {
              token.groups = (profile as any)['https://eventcatalog.dev/groups'] || [];
              token.roles = (profile as any)['https://eventcatalog.dev/roles'] || [];
            } else if (account.provider === OIDC_PROVIDER_ID) {
              const oidcConfig = authConfig.providers?.oidc ?? {};
              const { groups, roles } = getOidcGroupsAndRoles({
                options: oidcConfig,
                profile,
                accessToken: account.access_token,
              });
              token.groups = groups;
              token.roles = roles;
            }

            // Store access token for potential API calls
            token.accessToken = account.access_token;
          }

          return token;
        },
        async session({ session, token }: { session: Session; token: any }) {
          // Add provider info to session
          if (token?.provider) {
            (session.user as any).provider = token.provider;
          }
          // The name the catalog gives its OpenID Connect provider, for the user menu. Read from the config on every
          // request rather than stored in the token, so renaming the provider shows up without signing in again
          if (token?.provider === OIDC_PROVIDER_ID) {
            (session.user as any).providerName = getOidcProviderName(authConfig.providers?.oidc);
          }
          if (token?.login) {
            (session.user as any).username = token.login;
          }

          // Add groups to session
          if (token?.groups) {
            (session.user as any).groups = token.groups;
          }

          // Add roles if available
          if (token?.roles) {
            (session.user as any).roles = token.roles;
          }

          // Add access token to session
          if (token?.accessToken) {
            (session as any).accessToken = token.accessToken;
          }

          return session;
        },
      },
      pages: {
        signIn: buildUrl('/auth/login'),
        error: buildUrl('/auth/error'),
      },
      session: {
        strategy: 'jwt' as const,
        maxAge: authConfig?.session?.maxAge || 30 * 24 * 60 * 60, // 30 days default
      },
      debug: authConfig?.debug || false,
    };
  } catch (error) {
    // Auth is enabled and eventcatalog.auth.js exists (isAuthEnabled checks both), so the file failed to load
    console.error('❌ Failed to load eventcatalog.auth.js, auth disabled:', error);
    return {
      providers: [],
      pages: {
        signIn: '/auth/disabled',
      },
    };
  }
};

export default defineConfig(await getAuthConfig());
