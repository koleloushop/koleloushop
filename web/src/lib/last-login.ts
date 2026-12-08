/**
 * Dernier compte connecté sur cet appareil : la page de connexion propose directement
 * « Continuer en tant que … » avec la méthode utilisée la dernière fois.
 * Rien de secret : seulement l'e-mail, le prénom et la méthode (jamais de mot de passe ni de jeton).
 */
export type LoginMethod = 'password' | 'google' | 'apple' | 'passkey' | 'magic';
export interface LastLogin { email: string; name: string; method: LoginMethod; at: number }

const KEY = 'kls_last_login';
const MAX_AGE = 180 * 86_400_000;

export function readLastLogin(): LastLogin | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null') as LastLogin | null;
    if (!v?.email || Date.now() - (v.at || 0) > MAX_AGE) return null;
    return v;
  } catch {
    return null;
  }
}

export function saveLastLogin(user: { email: string; firstName?: string }, method?: LoginMethod) {
  try {
    const prev = readLastLogin();
    const keepMethod = prev?.email === user.email ? prev.method : 'password';
    localStorage.setItem(KEY, JSON.stringify({ email: user.email, name: user.firstName || '', method: method ?? keepMethod, at: Date.now() }));
  } catch { /* navigation privée : rien à mémoriser */ }
}

export function forgetLastLogin() {
  try { localStorage.removeItem(KEY); } catch { /* rien */ }
}
