const STORAGE_KEYS = {
  token: 'pg_token',
  user: 'pg_user',
};

// Login is fully static: no backend, this is the only valid account.
const DEMO_ACCOUNT = {
  username: 'nova-demo-user',
  password: 'nova2026',
  token: 'demo-token-nova-2026',
};

function matchesDemoAccount(username, password) {
  return String(username || '').trim().toLowerCase() === DEMO_ACCOUNT.username && String(password || '') === DEMO_ACCOUNT.password;
}

function isDemoSession(session) {
  if (!session || !session.token) return false;
  return session.token === DEMO_ACCOUNT.token;
}

function getStorage() {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage || window.localStorage;
  } catch {
    return null;
  }
}

function readStorageItem(key) {
  const storage = getStorage();
  if (!storage) return null;
  try {
    return storage.getItem(STORAGE_KEYS[key]) || null;
  } catch {
    return null;
  }
}

function writeStorageItem(key, value) {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS[key], value);
  } catch {
    // Ignore storage quota/access issues in browser environments.
  }
}

function removeStorageItem(key) {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEYS[key]);
  } catch {
    // Ignore removal failures.
  }
}

function validateCredentials(username, password) {
  if (typeof username !== 'string' || typeof password !== 'string') {
    return {
      ok: false,
      message: 'Username and password are required.',
    };
  }

  const trimmedUsername = username.trim();
  const trimmedPassword = password.trim();

  if (!trimmedUsername) {
    return {
      ok: false,
      message: 'Please enter a username.',
    };
  }

  if (trimmedPassword.length < 6) {
    return {
      ok: false,
      message: 'Password must be at least 6 characters long.',
    };
  }

  if (!matchesDemoAccount(trimmedUsername, trimmedPassword)) {
    return {
      ok: false,
      message: 'Invalid username or password.',
    };
  }

  return {
    ok: true,
    username: trimmedUsername,
    password: trimmedPassword,
    demo: true,
  };
}

function getSession() {
  try {
    const token = readStorageItem('token');
    const user = readStorageItem('user');
    if (!token) return null;
    return {
      token,
      user: user ? JSON.parse(user) : null,
    };
  } catch {
    return null;
  }
}

function isLoggedIn() {
  return Boolean(getSession());
}

function clearSession() {
  removeStorageItem('token');
  removeStorageItem('user');

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('novafi-auth-changed', { detail: { loggedIn: false } }));
  }
}

// Static equivalent of a "verify with the server" check: valid only if the
// stored session is the demo session, since that's the only account there is.
async function verifyTokenWithApi() {
  const session = getSession();
  if (!session || !session.token) {
    return { ok: false, reason: 'No active session.' };
  }

  if (isDemoSession(session)) {
    return {
      ok: true,
      user: session.user || {
        id: 1,
        username: DEMO_ACCOUNT.username,
        created_at: new Date().toISOString(),
      },
      session,
    };
  }

  return { ok: false, reason: 'Session invalid.' };
}

function redirectIfAuthenticated(router) {
  if (typeof window === 'undefined') return Promise.resolve(false);

  return (async () => {
    const session = getSession();
    if (!session || !session.token) return false;

    const valid = await verifyTokenWithApi();
    if (valid.ok) {
      if (router && typeof router.push === 'function') {
        router.push('/swap');
      } else {
        window.location.href = '/swap';
      }
      return true;
    }

    clearSession();
    return false;
  })();
}

module.exports = {
  STORAGE_KEYS,
  DEMO_ACCOUNT,
  matchesDemoAccount,
  isDemoSession,
  validateCredentials,
  getSession,
  isLoggedIn,
  clearSession,
  verifyTokenWithApi,
  redirectIfAuthenticated,
};
