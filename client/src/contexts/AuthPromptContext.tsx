/**
 * The "Create an account to do this" pop-up for guests.
 *
 * Guests can browse; any action opens this pop-up instead. It is opened by:
 * - useRequireAuth() in a component, before an action runs;
 * - <GuestBlocked/> for pages that only make sense with an account;
 * - apiRequest() whenever the server answers 401, as a safety net for any
 *   action that was not wrapped.
 * After logging in or signing up the visitor is sent back to the page they were on.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { UserPlus, LogIn } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

import {
  AUTH_REQUIRED_EVENT,
  markAuthPromptOpened,
  rememberReturnTo,
  safePath,
} from "@/lib/authPrompt";

export { requestAuthPrompt, authPromptJustOpened, rememberReturnTo, takeReturnTo, withNext } from "@/lib/authPrompt";

type OpenOptions = { onClose?: () => void };
type Ctx = { openAuthPrompt: (o?: OpenOptions) => void };
const AuthPromptContext = createContext<Ctx | undefined>(undefined);

export function AuthPromptProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const onCloseRef = useRef<(() => void) | undefined>();
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();

  const openAuthPrompt = useCallback((o?: OpenOptions) => {
    markAuthPromptOpened();
    onCloseRef.current = o?.onClose;
    setOpen(true);
  }, []);

  useEffect(() => {
    const handler = () => {
      if (!isAuthenticated) openAuthPrompt();
    };
    window.addEventListener(AUTH_REQUIRED_EVENT, handler);
    return () => window.removeEventListener(AUTH_REQUIRED_EVENT, handler);
  }, [isAuthenticated, openAuthPrompt]);

  // Logged in meanwhile (another tab): nothing to ask for.
  useEffect(() => {
    if (isAuthenticated) setOpen(false);
  }, [isAuthenticated]);

  const go = (path: "/register" | "/login") => {
    const here = window.location.pathname + window.location.search;
    rememberReturnTo(here);
    onCloseRef.current = undefined;
    setOpen(false);
    const next = safePath(here);
    setLocation(next ? `${path}?next=${encodeURIComponent(next)}` : path);
  };

  const close = () => {
    setOpen(false);
    const cb = onCloseRef.current;
    onCloseRef.current = undefined;
    cb?.();
  };

  return (
    <AuthPromptContext.Provider value={{ openAuthPrompt }}>
      {children}
      <Dialog open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
        <DialogContent className="max-w-sm" data-testid="dialog-auth-required">
          <DialogHeader>
            <DialogTitle>Create an account to do this</DialogTitle>
            <DialogDescription>
              You can look around as a guest. To join, post, register or chat, you need a free account.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col gap-2 sm:flex-col sm:space-x-0">
            <Button className="w-full" onClick={() => go("/register")} data-testid="button-auth-create-account">
              <UserPlus className="w-4 h-4 mr-2" />
              Create account
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => go("/login")}
              data-testid="button-auth-log-in"
            >
              <LogIn className="w-4 h-4 mr-2" />
              Log in
            </Button>
            <Button variant="ghost" className="w-full" onClick={close} data-testid="button-auth-keep-browsing">
              Keep browsing
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AuthPromptContext.Provider>
  );
}

export function useAuthPrompt() {
  const ctx = useContext(AuthPromptContext);
  if (!ctx) throw new Error("useAuthPrompt must be used within AuthPromptProvider");
  return ctx;
}

/**
 * Returns guard(): true if logged in; for a guest it opens the pop-up and
 * returns false. Use as `if (!guard()) return;` at the top of an action.
 */
export function useRequireAuth() {
  const { isAuthenticated } = useAuth();
  const { openAuthPrompt } = useAuthPrompt();
  return useCallback(() => {
    if (isAuthenticated) return true;
    openAuthPrompt();
    return false;
  }, [isAuthenticated, openAuthPrompt]);
}
