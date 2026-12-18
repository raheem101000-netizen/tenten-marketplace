/**
 * Plain helpers for the guest sign-up pop-up (no React, no imports), so the
 * API client can ask for the pop-up without import cycles.
 */
export const AUTH_REQUIRED_EVENT = "tenten:auth-required";
const RETURN_KEY = "tenten:returnTo";
let lastPromptAt = 0;

/** Ask for the pop-up from anywhere (used by apiRequest on a 401). */
export function requestAuthPrompt() {
  lastPromptAt = Date.now();
  window.dispatchEvent(new Event(AUTH_REQUIRED_EVENT));
}

/** True right after the pop-up was asked for: error toasts for the same click are skipped. */
export const authPromptJustOpened = () => Date.now() - lastPromptAt < 2000;

/** Only same-site paths, never "//evil.com" or "/login" loops. */
export function safePath(p: string | null | undefined): string | null {
  if (!p || !p.startsWith("/") || p.startsWith("//") || p.startsWith("/\\")) return null;
  if (/^\/(login|register|check-email|verify|forgot-password|reset-password)(\/|\?|$)/.test(p)) return null;
  return p;
}

export function rememberReturnTo(path: string) {
  const p = safePath(path);
  if (p) sessionStorage.setItem(RETURN_KEY, p);
}

/** Where to go after login/sign-up: ?next=..., else the remembered page, else home. Clears it. */
export function takeReturnTo(): string {
  const fromQuery = safePath(new URLSearchParams(window.location.search).get("next"));
  const stored = safePath(sessionStorage.getItem(RETURN_KEY));
  sessionStorage.removeItem(RETURN_KEY);
  return fromQuery || stored || "/";
}

/** Same as takeReturnTo but leaves it in place. */
export function peekReturnTo(): string {
  return (
    safePath(new URLSearchParams(window.location.search).get("next")) ||
    safePath(sessionStorage.getItem(RETURN_KEY)) ||
    "/"
  );
}

/** Keeps ?next= when moving between the login and sign-up pages. */
export function withNext(path: string): string {
  const next = safePath(new URLSearchParams(window.location.search).get("next"));
  return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}


/**
 * "Just browse": a logged-out visitor chose to look around without an account.
 * Remembered for this browser session, so Home stops sending them to the login page.
 */
const BROWSE_KEY = "tenten:justBrowsing";

export function chooseToBrowse() {
  try { sessionStorage.setItem(BROWSE_KEY, "1"); } catch {}
}

export function isBrowsingAsGuest(): boolean {
  try { return sessionStorage.getItem(BROWSE_KEY) === "1"; } catch { return false; }
}

export function markAuthPromptOpened() {
  lastPromptAt = Date.now();
}
