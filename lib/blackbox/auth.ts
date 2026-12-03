// BlackBox v2 local sign-in. Local-first and honest: accounts live ONLY in
// this browser's localStorage. There is no BlackBox account server.
// Passwords are never stored in plaintext: SHA-256(salt + password) via
// WebCrypto (crypto.subtle), with a per-user random salt.

export interface LocalUser { id: string; name: string; email: string; salt: string; hash: string; createdAt: number; demo?: boolean; }
export interface Session { userId: string; email: string; name: string; signedInAt: number; demo?: boolean; }

const USERS_KEY = "blackbox-v2-users";
const SESSION_KEY = "blackbox-v2-session";

function randSalt(): string {
  const a = new Uint8Array(16);
  crypto.getRandomValues(a);
  return Array.from(a).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}::${password}`);
  if (crypto?.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  // Fallback for non-secure contexts (should not happen on localhost/https):
  // FNV-1a — clearly weaker, only so the flow still functions in dev.
  let h = 0x811c9dc5;
  const s = `${salt}::${password}`;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return `fnv${(h >>> 0).toString(16)}`;
}

export function loadUsers(): LocalUser[] {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); } catch { return []; }
}
function saveUsers(u: LocalUser[]) { localStorage.setItem(USERS_KEY, JSON.stringify(u)); }

export function loadSession(): Session | null {
  try { const s = JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); return s && s.userId ? s : null; } catch { return null; }
}
export function saveSession(s: Session | null) {
  if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
  else localStorage.removeItem(SESSION_KEY);
}

export async function createAccount(name: string, email: string, password: string): Promise<{ user?: LocalUser; error?: string }> {
  const em = email.trim().toLowerCase();
  if (!name.trim()) return { error: "Add your name so BlackBox can greet you properly." };
  if (!/^\S+@\S+\.\S+$/.test(em)) return { error: "That email doesn't look right." };
  if (password.length < 6) return { error: "Use at least 6 characters for the password." };
  const users = loadUsers();
  if (users.some((u) => u.email === em)) return { error: "An account with that email already exists on this device — sign in instead." };
  const salt = randSalt();
  const hash = await hashPassword(password, salt);
  const user: LocalUser = { id: Math.random().toString(36).slice(2, 10), name: name.trim(), email: em, salt, hash, createdAt: Date.now() };
  saveUsers([...users, user]);
  return { user };
}

export async function verifySignIn(email: string, password: string): Promise<{ user?: LocalUser; error?: string }> {
  const em = email.trim().toLowerCase();
  const user = loadUsers().find((u) => u.email === em);
  if (!user) return { error: "No account with that email on this device. Create one, or continue as Demo." };
  if (user.demo) return { user };
  const hash = await hashPassword(password, user.salt);
  if (hash !== user.hash) return { error: "Wrong password. Check it and try again — the account is only on this device, so there's no reset email, by design." };
  return { user };
}

export function demoAccount(): LocalUser {
  const users = loadUsers();
  let demo = users.find((u) => u.demo);
  if (!demo) {
    demo = { id: "demo-user", name: "Demo User", email: "demo@blackbox.local", salt: "demo", hash: "demo", createdAt: Date.now(), demo: true };
    saveUsers([...users, demo]);
  }
  return demo;
}

export function sessionFor(user: LocalUser): Session {
  return { userId: user.id, email: user.email, name: user.name, signedInAt: Date.now(), demo: user.demo };
}
export function initials(name: string): string {
  return name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "BB";
}
