import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as authService from '../services/authService';
import { setAuthToken, setRefreshHandler, setUnauthorizedHandler } from '../services/apiClient';
import { getItem, setItem, removeItem, removeByPrefix, STORAGE_KEYS } from '../utils/storage';
import { hasPermission } from '../constants/permissions';
import { AuthContext } from './contexts';


// Keys left behind by the on-device sample database of earlier builds.
const LEGACY_KEYS = ['mockDb', 'mockDbVersion'];
// Patient charts used to be kept on the phone; they now live on the server.
const LEGACY_PREFIXES = ['patientAssessment:', 'patientExtras:'];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [restoring, setRestoring] = useState(true);
  const refreshTokenRef = useRef(null);
  // The live access token: a request can refresh it while saveProfile is running.
  const tokenRef = useRef(null);

  const clearSession = useCallback(async () => {
    setAuthToken(null);
    refreshTokenRef.current = null;
    tokenRef.current = null;
    setUser(null);
    setToken(null);
    await removeItem(STORAGE_KEYS.SESSION);
  }, []);

  const startSession = useCallback(async session => {
    setAuthToken(session.token);
    refreshTokenRef.current = session.refreshToken || null;
    tokenRef.current = session.token;
    await setItem(STORAGE_KEYS.SESSION, {
      token: session.token,
      refreshToken: session.refreshToken || null,
      user: session.user,
    });
    setToken(session.token);
    setUser(session.user);
  }, []);

  // Restore the saved session on launch. The user is rebuilt from the stored
  // token so role and email always follow the token's claims.
  useEffect(() => {
    let mounted = true;
    (async () => {
      await Promise.all([
        ...LEGACY_KEYS.map(key => removeItem(key).catch(() => {})),
        removeByPrefix(LEGACY_PREFIXES).catch(() => {}),
      ]);
      const session = await getItem(STORAGE_KEYS.SESSION);
      if (session?.token && session?.user) {
        let restored;
        try {
          restored = authService.normalizeUser(session.user, session.token);
        } catch (e) {
          restored = null;
        }
        let next = restored && { token: session.token, refreshToken: session.refreshToken, user: restored };
        // Sessions saved by older builds lack the real patient / doctor /
        // receptionist id: refresh once so the server supplies it. If that is
        // not possible right now (offline, no refresh token), keep the session.
        if (next && session.refreshToken && authService.needsProfileId(restored)) {
          next = (await authService.refresh(session.refreshToken).catch(() => null)) || next;
        }
        if (next && mounted) {
          await startSession(next);
        } else if (!next) {
          await removeItem(STORAGE_KEYS.SESSION);
        }
      }
      if (mounted) setRestoring(false);
    })();
    setUnauthorizedHandler(() => {
      clearSession();
    });
    setRefreshHandler(async () => {
      if (!refreshTokenRef.current) return false;
      try {
        await startSession(await authService.refresh(refreshTokenRef.current));
        return true;
      } catch (e) {
        return false;
      }
    });
    return () => {
      mounted = false;
    };
  }, [clearSession, startSession]);

  const login = useCallback(
    async (email, password) => {
      const session = await authService.login(email, password);
      await startSession(session);
      return session.user;
    },
    [startSession],
  );

  /** Patient sign-up. Signs in when the backend returns a token. */
  const register = useCallback(
    async values => {
      const session = await authService.register(values);
      if (session.token && session.user) {
        await startSession(session);
        return { signedIn: true, user: session.user };
      }
      return { signedIn: false, user: session.user };
    },
    [startSession],
  );

  const logout = useCallback(async () => {
    await authService.logout(refreshTokenRef.current);
    await clearSession();
  }, [clearSession]);

  const updateUser = useCallback(
    async changes => {
      const next = { ...user, ...changes };
      setUser(next);
      await setItem(STORAGE_KEYS.SESSION, { token, refreshToken: refreshTokenRef.current, user: next });
    },
    [user, token],
  );

  /**
   * Saves the signed-in user's own profile on the server: the photo first
   * (POST /auth/me/photo) when one was picked, then the fields (PUT /auth/me)
   * when any were given. The server's answer replaces the stored user.
   * @param {object} changes   name, phone and, for doctors, the professional fields
   * @param {object} [photo]   { uri, type, fileName } from the image picker
   */
  const saveProfile = useCallback(
    async (changes = {}, photo = null) => {
      let next = { ...user };
      if (photo) {
        next.profileImage = await authService.uploadPhoto(photo);
      }
      if (Object.keys(changes).length) {
        const fromServer = await authService.updateMe(changes, user.role, tokenRef.current);
        next = { ...next, ...fromServer, profileImage: fromServer.profileImage ?? next.profileImage };
      }
      setUser(next);
      await setItem(STORAGE_KEYS.SESSION, {
        token: tokenRef.current,
        refreshToken: refreshTokenRef.current,
        user: next,
      });
      return next;
    },
    [user],
  );

  const can = useCallback(
    permission => (user ? hasPermission(user.role, permission) : false),
    [user],
  );

  const value = useMemo(
    () => ({ user, token, restoring, login, register, logout, updateUser, saveProfile, can }),
    [user, token, restoring, login, register, logout, updateUser, saveProfile, can],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
