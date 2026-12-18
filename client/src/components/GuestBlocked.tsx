import { useEffect } from "react";
import { useLocation } from "wouter";
import { Lock } from "lucide-react";
import { MobileLayout } from "@/components/layouts/MobileLayout";
import { useAuthPrompt } from "@/contexts/AuthPromptContext";

/**
 * Stands in for a page that needs an account (My page, Account, messages,
 * notifications, creating things...). Opens the sign-up pop-up; closing it
 * goes back home. After logging in the visitor lands on the page they asked for.
 */
export function GuestBlocked() {
  const { openAuthPrompt } = useAuthPrompt();
  const [, setLocation] = useLocation();

  useEffect(() => {
    openAuthPrompt({ onClose: () => setLocation("/") });
  }, [openAuthPrompt, setLocation]);

  return (
    <MobileLayout>
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-muted-foreground" data-testid="guest-blocked">
        <Lock className="w-8 h-8" />
        <p className="text-sm">This page needs an account.</p>
      </div>
    </MobileLayout>
  );
}
