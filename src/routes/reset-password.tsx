import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/reset-password")({
  head: () => pageHead("Reset your password", "Securely reset your Uni-Guide account password."),
  component: Reset,
});
function Reset() {
  const [recovery, setRecovery] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setRecovery(new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery");
  }, []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const password = String(new FormData(e.currentTarget).get("password"));
    const { error } = await supabase.auth.updateUser({ password });
    if (error) setError(error.message);
    else setDone(true);
    setBusy(false);
  }
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="mb-6 text-2xl font-bold">Set a new password</h1>
      {done ? (
        <>
          <p className="mb-5 text-primary">Your password has been updated.</p>
          <Button asChild>
            <Link to="/auth">Back to sign in</Link>
          </Button>
        </>
      ) : recovery ? (
        <form onSubmit={submit} className="space-y-5">
          <label className="form-field">
            New password
            <input
              type="password"
              name="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button disabled={busy}>Update password</Button>
        </form>
      ) : (
        <>
          <p className="mb-5 text-sm text-muted-foreground">
            Open the secure password reset link from your email to continue.
          </p>
          <Button asChild variant="outline">
            <Link to="/auth">Request a new link</Link>
          </Button>
        </>
      )}
    </div>
  );
}
