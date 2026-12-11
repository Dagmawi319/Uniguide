import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Compass,
  Building2,
  MessageSquare,
  ShieldCheck,
  ArrowUpRight,
  LogOut,
  Globe2,
  Scale,
} from "lucide-react";
import { BrandMark } from "./brand";
import { useSession } from "./session";
import { Button } from "./ui/button";
import { supabase } from "@/integrations/supabase/client";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <Link to="/" className="desktop-only flex items-center gap-2 px-2">
          <BrandMark />
          <div>
            <div className="font-heading text-lg font-extrabold">
              uni<span className="text-primary">guide</span>
              <span className="text-primary">.</span>
            </div>
            <div className="mt-0.5 text-[9px] text-muted-foreground">
              ONE GUIDE. EVERY UNIVERSITY.
            </div>
          </div>
        </Link>
        <div className="desktop-only mt-12 mb-3 px-3 text-[10px] font-semibold tracking-widest text-muted-foreground">
          EXPLORE & DISCOVER
        </div>
        <nav className="space-y-1">
          <Link to="/" className="nav-item" activeOptions={{ exact: true }}>
            <Compass size={18} />
            <span>Discover</span>
          </Link>
          <Link to="/universities" className="nav-item">
            <Building2 size={18} />
            <span>Universities</span>
          </Link>
          <Link to="/compare" className="nav-item">
            <Scale size={18} />
            <span>Compare</span>
          </Link>
          <Link to="/chat" className="nav-item">
            <MessageSquare size={18} />
            <span>Ask Uni-Guide</span>
            <span className="desktop-only ml-auto rounded-sm bg-accent px-1.5 text-[9px] text-primary">
              AI
            </span>
          </Link>
          <Link to="/admin" className="nav-item">
            <ShieldCheck size={18} />
            <span>Administration</span>
          </Link>
        </nav>
        <div className="desktop-only mt-auto">
          <div className="border-t border-border px-3 pt-6 pb-6">
            <div className="mb-2 flex items-center gap-2 text-xs text-primary">
              <ShieldCheck size={15} /> Information you can trust
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              University information.
              <br />
              Official sources. Clear answers.
            </p>
            <Link to="/chat" className="mt-4 flex items-center gap-2 text-xs">
              Meet your university guide <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="flex items-center gap-3 border-t border-border pt-5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-sm">
              {user ? (
                (user.user_metadata?.["display_name"] || user.email || "U")
                  .slice(0, 1)
                  .toUpperCase()
              ) : (
                <Globe2 size={17} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-medium">
                {user
                  ? user.user_metadata?.["display_name"] || "Your account"
                  : "Your journey starts here"}
              </div>
              <div className="truncate text-[10px] text-muted-foreground">
                {user ? user.email : "Find your next chapter"}
              </div>
            </div>
            {user && (
              <Button variant="ghost" size="icon" title="Sign out" onClick={signOut}>
                <LogOut />
              </Button>
            )}
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="flex h-[81px] items-center justify-between border-b border-border px-5 md:px-10">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Your next chapter.</span>
            <span className="hidden font-medium sm:inline">Starts with the right information.</span>
          </div>
          <div className="flex items-center gap-5">
            <span className="desktop-only flex items-center gap-2 text-xs text-muted-foreground">
              <Globe2 size={15} /> English
            </span>
            {user ? (
              <Button variant="outline" size="sm" onClick={signOut}>
                <LogOut /> Sign out
              </Button>
            ) : (
              <Button variant="outline" size="sm" asChild>
                <Link to="/auth">
                  Sign in <ArrowUpRight size={14} />
                </Link>
              </Button>
            )}
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
