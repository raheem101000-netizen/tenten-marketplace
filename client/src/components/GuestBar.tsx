import { useLocation } from "wouter";
import { LogIn, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { rememberReturnTo } from "@/contexts/AuthPromptContext";

/** Shown at the top of every page for visitors who are not logged in. */
export function GuestBar() {
  const { isAuthenticated, isLoading } = useAuth();
  const [location, setLocation] = useLocation();

  if (isLoading || isAuthenticated) return null;
  // The login and sign-up pages already are the way in.
  if (/^\/(login|register|forgot-password|reset-password|verify|check-email)/.test(location)) return null;

  const go = (path: "/login" | "/register") => {
    const here = window.location.pathname + window.location.search;
    rememberReturnTo(here);
    setLocation(here === "/" ? path : `${path}?next=${encodeURIComponent(here)}`);
  };

  return (
    <div
      className="relative z-40 flex items-center justify-between gap-3 px-4 py-2 border-b border-white/10 bg-background/80 backdrop-blur"
      data-testid="guest-bar"
    >
      <span className="text-xs text-muted-foreground truncate">You are browsing as a guest</span>
      <div className="flex items-center gap-2 shrink-0">
        <Button size="sm" variant="ghost" onClick={() => go("/login")} data-testid="button-guest-login">
          <LogIn className="w-4 h-4 mr-1" />
          Log in
        </Button>
        <Button size="sm" onClick={() => go("/register")} data-testid="button-guest-register">
          <UserPlus className="w-4 h-4 mr-1" />
          Create account
        </Button>
      </div>
    </div>
  );
}
