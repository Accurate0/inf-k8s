import { type User, UserManager, WebStorageStateStore } from 'oidc-client-ts';

// the `console` public kanidm client from app.yaml; dev can sign in as another public client, e.g. graph
const CLIENT_ID = import.meta.env.VITE_OIDC_CLIENT ?? 'console';
const AUTHORITY = `https://idm.anurag.sh/oauth2/openid/${CLIENT_ID}`;
export const SIGNED_OUT_PATH = '/signed-out';

// localStorage so the pkce state survives the redirect to kanidm and back
const store = new WebStorageStateStore({ store: window.localStorage });

const userManager = new UserManager({
  authority: AUTHORITY,
  client_id: CLIENT_ID,
  redirect_uri: `${window.location.origin}/callback`,
  post_logout_redirect_uri: window.location.origin,
  response_type: 'code',
  scope: 'openid email profile groups',
  automaticSilentRenew: true,
  userStore: store,
  stateStore: store,
});

let currentUser: User | null = null;
const tokenListeners = new Set<() => void>();

userManager.events.addUserLoaded((user) => {
  currentUser = user;
  tokenListeners.forEach((listener) => listener());
});

export const getAccessToken = () => currentUser?.access_token ?? null;

export const onTokenRenewed = (listener: () => void) => {
  tokenListeners.add(listener);
  return () => tokenListeners.delete(listener);
};

export const currentUserName = () =>
  currentUser?.profile.preferred_username ?? currentUser?.profile.name ?? null;

export async function signInAgain(): Promise<never> {
  const { pathname, search, hash } = window.location;
  await userManager.signinRedirect({ state: pathname + search + hash });
  return new Promise<never>(() => {});
}

// kanidm has no end-session endpoint: revoke this client's tokens and forget them
export async function signOut(): Promise<void> {
  try {
    await userManager.revokeTokens();
  } catch (e) {
    console.warn('token revocation failed', e);
  }
  await userManager.removeUser();
  currentUser = null;
  window.location.assign(SIGNED_OUT_PATH);
}

export async function ensureAuthenticated(): Promise<void> {
  if (window.location.pathname === SIGNED_OUT_PATH) {
    return;
  }

  const params = new URLSearchParams(window.location.search);
  if (window.location.pathname === '/callback' && params.has('code')) {
    try {
      currentUser = await userManager.signinRedirectCallback();
    } catch (e) {
      window.history.replaceState({}, '', '/');
      throw new Error(`Sign-in failed: ${e instanceof Error ? e.message : String(e)}`, {
        cause: e,
      });
    }
    const back = typeof currentUser.state === 'string' ? currentUser.state : '/';
    window.history.replaceState({}, '', back.startsWith('/') ? back : '/');
  }

  currentUser = currentUser ?? (await userManager.getUser());
  if (!currentUser || currentUser.expired) {
    await signInAgain();
  }
}
