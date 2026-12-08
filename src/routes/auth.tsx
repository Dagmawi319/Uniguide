import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useSession } from "@/components/session";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/brand";
import { pageHead } from "@/lib/head";
import { ArrowRight, Mail, ShieldCheck } from "lucide-react";
export const Route = createFileRoute("/auth")({
  head: () =>
    pageHead(
      "Sign in",
      "Sign in to Uni-Guide to keep your university conversations across devices.",
    ),
  component: Auth,
});
function Auth() {
  const { user } = useSession();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    setNotice("");
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setNotice("Check your email for a secure password reset link.");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { display_name: String(form.get("name")) },
          },
        });
        if (error) throw error;
        if (data.session) await navigate({ to: "/chat" });
        else setNotice("Check your email to confirm your account before signing in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await navigate({ to: "/chat" });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in could not be completed.");
    } finally {
      setBusy(false);
    }
  }
  async function social(provider: "google" | "lovable") {
    setBusy(true);
    setError("");
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (result.error) setError(result.error.message);
    else if (!result.redirected) await navigate({ to: "/chat" });
    setBusy(false);
  }
  return (
    <div className="mx-auto max-w-md px-6 pt-12 pb-24">
      <BrandMark className="mb-7 size-12 text-primary" />
      <div className="mb-3 text-[10px] font-semibold tracking-widest text-primary">
        YOUR UNIVERSITY JOURNEY
      </div>
      <h1 className="text-3xl font-bold">
        {user
          ? "You’re signed in."
          : mode === "signup"
            ? "Your next chapter starts here."
            : mode === "forgot"
              ? "Reset your password."
              : "Welcome back."}
      </h1>
      <p className="mt-3 mb-8 text-sm leading-6 text-muted-foreground">
        Keep your questions, answers, and university conversations together.
      </p>
      {user ? (
        <Button asChild>
          <Link to="/chat">
            Continue to your conversations <ArrowRight />
          </Link>
        </Button>
      ) : (
        <>
          <form onSubmit={submit} className="space-y-5">
            {mode === "signup" && (
              <label className="form-field">
                Your name
                <input name="name" autoComplete="name" required placeholder="Full name" />
              </label>
            )}
            <label className="form-field">
              Email address
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
              />
            </label>
            {mode !== "forgot" && (
              <label className="form-field">
                Password
                <input
                  type="password"
                  name="password"
                  minLength={8}
                  required
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  placeholder="At least 8 characters"
                />
              </label>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            {notice && (
              <p role="status" className="flex gap-2 text-sm text-primary">
                <Mail className="shrink-0" size={17} />
                {notice}
              </p>
            )}
            <Button disabled={busy} type="submit" className="h-11 w-full">
              {busy
                ? "Please wait…"
                : mode === "signup"
                  ? "Create account"
                  : mode === "forgot"
                    ? "Send reset link"
                    : "Sign in"}
              <ArrowRight size={16} />
            </Button>
          </form>
          {mode === "login" && (
            <Button
              variant="link"
              size="sm"
              className="mt-2 px-0"
              onClick={() => {
                setMode("forgot");
                setError("");
                setNotice("");
              }}
            >
              Forgot password?
            </Button>
          )}
          {mode !== "forgot" && (
            <>
              <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                or continue with
                <span className="h-px flex-1 bg-border" />
              </div>
              <div className="space-y-3">
                <Button
                  variant="outline"
                  className="h-11 w-full"
                  disabled={busy}
                  onClick={() => social("google")}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                  Continue with Google
                </Button>
                <Button
                  variant="outline"
                  className="h-11 w-full"
                  disabled={busy}
                  onClick={() => social("lovable")}
                >
                  <LovableMark />
                  Continue with Lovable
                </Button>
              </div>
            </>
          )}
          <p className="mt-6 text-center text-xs text-muted-foreground">
            {mode === "signup"
              ? "Already have an account?"
              : mode === "forgot"
                ? "Remember your password?"
                : "New to Uni-Guide?"}{" "}
            <Button
              variant="link"
              size="sm"
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login");
                setError("");
                setNotice("");
              }}
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </Button>
          </p>
          <div className="mt-7 flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
            <ShieldCheck size={14} /> Your conversations stay private.
          </div>
        </>
      )}
    </div>
  );
}
