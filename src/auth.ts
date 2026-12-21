// SPDX-FileCopyrightText: 2025 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

import { isBuilding, settings } from "@/config";
import type { User as IamUser } from "@/models/scim";
import { logger } from "@/utils/logger";
import { betterAuth } from "better-auth";
import type { BetterAuthOptions, OAuth2Tokens } from "better-auth";
import { genericOAuth } from "better-auth/plugins";
import { headers, cookies } from "next/headers";
import { nextCookies } from "better-auth/next-js";
import Database from "better-sqlite3";

const {
  IAM_API_URL,
  IAM_DASHBOARD_BASE_URL,
  IAM_DASHBOARD_BASE_PATH,
  IAM_DASHBOARD_AUTH_SECRET,
  IAM_DASHBOARD_CLIENT_ID,
  IAM_DASHBOARD_CLIENT_SECRET,
  IAM_DASHBOARD_OIDC_SCOPES,
  IAM_DASHBOARD_OIDC_ADMIN_SCOPES,
} = settings;

const discoveryUrl = `${IAM_API_URL}/.well-known/openid-configuration`;

async function wellKnown() {
  const response = await fetch(discoveryUrl);
  return await response.json();
}

export async function refreshAccessToken(refreshToken: string, scope?: string) {
  const body = new URLSearchParams();
  body.append("grant_type", "refresh_token");
  body.append("refresh_token", refreshToken);
  body.append("client_id", IAM_DASHBOARD_CLIENT_ID);
  body.append("client_secret", IAM_DASHBOARD_CLIENT_SECRET);
  if (scope) {
    body.append("scope", scope);
  }
  const { token_endpoint } = await wellKnown();
  const res = await fetch(token_endpoint, {
    method: "POST",
    body,
  });
  if (!res.ok) {
    await signOut();
    throw new Error(
      `Refreshing access token failed with status: ${res.status}, error ${await res.text()}`
    );
  }
  const data = await res.json();
  const tokens: OAuth2Tokens = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    tokenType: data.token_type,
    scopes: data.scope?.split(" "),
    idToken: data.id_token,
  };

  if (data.expires_in) {
    const now = new Date();
    tokens.accessTokenExpiresAt = new Date(
      now.getTime() + data.expires_in * 1000
    );
  }

  if (data.refresh_token_expires_in) {
    const now = new Date();
    tokens.refreshTokenExpiresAt = new Date(
      now.getTime() + data.refresh_token_expires_in * 1000
    );
  }
  return tokens;
}

const indigoIam = () =>
  genericOAuth({
    config: [
      {
        providerId: "indigo-iam",
        // Skip OIDC discovery while the app is being built: no requests are
        // handled at that time and the provider may be offline.
        discoveryUrl: isBuilding ? undefined : discoveryUrl,
        clientId: IAM_DASHBOARD_CLIENT_ID,
        clientSecret: IAM_DASHBOARD_CLIENT_SECRET,
        scopes: IAM_DASHBOARD_OIDC_ADMIN_SCOPES?.split(" "),
        pkce: true,
        getToken: async ({ code, codeVerifier, redirectURI }) => {
          /*
          1. At login, asks for highest privileges, i.e., admin scopes.
          2. If IAM returns those scopes, the user is an admin
          3. If the user is an admin, immediately refresh the token with
             default scopes.
          */
          // 1. Login with admin scopes
          const { token_endpoint } = await wellKnown();
          const body = new URLSearchParams();
          body.append("client_id", IAM_DASHBOARD_CLIENT_ID);
          body.append("client_secret", IAM_DASHBOARD_CLIENT_SECRET);
          body.append("scope", IAM_DASHBOARD_OIDC_ADMIN_SCOPES);
          body.append("code", code);
          body.append("redirect_uri", redirectURI);
          body.append("grant_type", "authorization_code");
          if (codeVerifier) {
            body.append("code_verifier", codeVerifier);
          }

          const response = await fetch(token_endpoint, {
            method: "POST",
            body,
          });
          const data = await response.json();

          const tokens = {
            accessToken: data.access_token,
            refreshToken: data.refresh_token,
            accessTokenExpiresAt: new Date(Date.now() + data.expires_in * 1000),
            scopes: data.scope?.split(" ") ?? [],
            raw: data,
          } satisfies OAuth2Tokens;

          // 2. Check if the users received admin scopes
          if (data.scope?.includes("iam:admin")) {
            logger.debug("Logged as admin, refreshing token with down scopes.");
            // 3. Refresh the token with lower scopes
            return await refreshAccessToken(
              tokens.refreshToken,
              IAM_DASHBOARD_OIDC_SCOPES
            );
          }
          return tokens;
        },
      },
    ],
  });

export const authConfig = (db: Database.Database) => {
  return {
    baseURL: `${IAM_DASHBOARD_BASE_URL}`,
    basePath: `${IAM_DASHBOARD_BASE_PATH}/api/auth/oauth2`,
    secret: IAM_DASHBOARD_AUTH_SECRET,
    database: db,
    user: {
      additionalFields: {
        sub: {
          type: "string",
          input: false,
          returned: true,
        },
      },
    },
    session: {
      expiresIn: 3600,
      additionalFields: {
        hasRoleAdmin: {
          type: "boolean",
          defaultValue: false,
        },
        accessToken: {
          type: "string",
          defaultValue: null,
        },
        refreshToken: {
          type: "string",
          defaultValue: null,
        },
        accessTokenExpiresAt: {
          type: "date",
          defaultValue: null,
          required: false,
        },
        refreshTokenExpiresAt: {
          type: "date",
          defaultValue: null,
          required: false,
        },
        scope: {
          type: "string",
          defaultValue: null,
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async userData => {
            return { data: { ...userData, sub: "sub" } };
          },
          after: async (userData, ctx) => {
            if (!ctx?.context) {
              return;
            }
            const userId = userData.id;
            const [account] =
              await ctx.context.internalAdapter.findAccountByUserId(userId);
            const data = {
              ...userData,
              sub: account.accountId,
            };
            await ctx.context.internalAdapter.updateUser(userId, data);
          },
        },
      },
      session: {
        create: {
          before: async (sessionData, ctx) => {
            if (!ctx) {
              return { data: { ...sessionData } };
            }
            const [account] =
              await ctx.context.internalAdapter.findAccountByUserId(
                sessionData.userId
              );
            const {
              accountId,
              accessToken,
              refreshToken,
              accessTokenExpiresAt,
              refreshTokenExpiresAt,
              scope,
            } = account;
            if (!accessToken) {
              throw new Error(
                "failed to get user info: access token not found"
              );
            }
            const user =
              (await ctx.context.internalAdapter.findUserById(
                sessionData.userId
              )) || undefined;

            if (!user) {
              throw new TypeError("user not found");
            }

            const hasRoleAdmin = await fetchRoleAdmin(accessToken);
            logger.info(
              `User ${formatUser({ ...user, sub: accountId })} logged in`
            );
            return {
              data: {
                ...sessionData,
                hasRoleAdmin,
                accessToken,
                refreshToken,
                accessTokenExpiresAt,
                refreshTokenExpiresAt,
                scope,
              },
            };
          },
        },
      },
    },
    account: {
      storeStateStrategy: "database",
      storeAccountCookie: false,
      updateAccountOnSignIn: true,
    },
    plugins: [indigoIam(), nextCookies()],
    advanced: {
      cookiePrefix: "indigo-iam",
    },
    telemetry: {
      enabled: false,
    },
  } satisfies BetterAuthOptions;
};

declare global {
  var cachedAuth: ReturnType<typeof createAuth> | undefined;
}

function createAuth() {
  return betterAuth(authConfig(globalThis.db));
}

type AuthInstance = ReturnType<typeof createAuth>;

// While `next build` runs, no requests are handled, so the real better-auth
// instance is never created: betterAuth() requires a secret
// (IAM_DASHBOARD_AUTH_SECRET) and refuses to start with a missing or default
// secret while NODE_ENV is "production", which `next build` sets. The secret
// is only provided at runtime.
//
// The only auth behavior reachable during the build is getSession(), called
// by the root layout when the /_not-found fallback is prerendered: there is
// no logged-in user at build time, so it reports no session. Any other
// access to the stub fails loudly.
const buildAuthStub = new Proxy({} as AuthInstance, {
  get(_target, prop) {
    if (prop === "api") {
      return { getSession: () => null };
    }
    throw new Error(
      `better-auth instance accessed during build (property '${String(
        prop
      )}'); the auth instance is only created at runtime.`
    );
  },
});

// Cached on globalThis so the auth instance is computed only once per process
export const auth: AuthInstance = isBuilding
  ? buildAuthStub
  : (globalThis.cachedAuth ?? createAuth());
export type User = typeof auth.$Infer.Session.user;
export type Session = typeof auth.$Infer.Session;

async function fetchRoleAdmin(accessToken: string) {
  const authorization = `Bearer ${accessToken}`;
  const response = await fetch(`${IAM_API_URL}/scim/Me`, {
    headers: { authorization },
  });
  if (!response.ok) {
    throw new Error("cannot fetch admin role");
  }
  const me = (await response.json()) as IamUser;
  const indigoUser = me["urn:indigo-dc:scim:schemas:IndigoUser"];
  return indigoUser?.authorities?.includes("ROLE_ADMIN") ?? false;
}

export async function getSession(): Promise<Session | null> {
  return await auth.api.getSession({
    headers: await headers(),
  });
}

export async function getAccessToken() {
  const session = await getSession();
  return {
    accessToken: session?.session.accessToken,
    refreshToken: session?.session.refreshToken,
    accessTokenExpiresAt: session?.session.accessTokenExpiresAt,
    refreshTokenExpiresAt: session?.session.refreshTokenExpiresAt,
    scope: session?.session.scope,
  };
}

/*
  Perform a refresh token flow with defined scope and save new tokens in the
  database
*/
export async function updateAccessToken(newScope: string) {
  const session = await getSession();
  if (!session) {
    logger.error("Cannot update tokens: session not found");
  }
  const user = session?.user;
  const refreshToken = session?.session.refreshToken;

  if (!refreshToken) {
    logger.error("Cannot update tokens: refresh token not found");
    return;
  }

  try {
    const tokens = await refreshAccessToken(refreshToken, newScope);
    const ctx = await auth.$context;
    await ctx.internalAdapter.updateSession(session.session.token, {
      accessToken: tokens.accessToken,
      accessTokenExpiresAt: tokens.accessTokenExpiresAt,
      refreshToken: tokens.refreshToken,
      refreshTokenExpiresAt: tokens.refreshTokenExpiresAt,
      scope: tokens.scopes?.join(" "),
    });
    logger.info(
      `User ${formatUser(user)} refreshed access token with new scopes: '${newScope}'`
    );
    return tokens.accessToken;
  } catch (e) {
    logger.error(
      `Failed to refresh access token for user ${formatUser(user)}, scopes '${newScope}': ${e}`
    );
    return null;
  }
}

export async function isUserAdmin() {
  const { scope } = await getAccessToken();
  return scope?.includes("iam:admin") ?? false;
}

export async function signIn() {
  const body = {
    provider: "indigo-iam",
    callbackURL: `${IAM_DASHBOARD_BASE_URL}${IAM_DASHBOARD_BASE_PATH}`,
  };
  const { url } = await auth.api.signInSocial({
    body,
  });
  return url; // '/authorize' endpoint
}

export async function signOut() {
  const session = await getSession();
  await auth.api.signOut({ headers: await headers() });
  const cookiesStore = await cookies();
  cookiesStore.delete("JSESSIONID"); // With Redis disabled
  cookiesStore.delete("SESSION"); // With Redis enabled
  const user = session?.user;
  logger.info(`User ${formatUser(user)} logged out`);
}

function formatUser(user: User | undefined) {
  return `'${user?.name}', email: '${user?.email}', sub: '${user?.sub}'`;
}
