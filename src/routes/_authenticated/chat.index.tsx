import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { MessageSquare, Plus, ArrowUpRight } from "lucide-react";
import { accountQuery, directoryQuery } from "@/lib/queries";
import { newThread } from "@/lib/data.functions";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/brand";
import { pageHead } from "@/lib/head";
import { toast } from "sonner";
export const Route = createFileRoute("/_authenticated/chat/")({
  validateSearch: (search: Record<string, unknown>): { university?: string } =>
    typeof search["university"] === "string" ? { university: search["university"] } : {},
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(accountQuery),
      context.queryClient.ensureQueryData(directoryQuery),
    ]),
  head: () =>
    pageHead(
      "Ask Uni-Guide",
      "Ask university questions and keep private, source-aware conversations in your account.",
    ),
  component: ChatHome,
});
function ChatHome() {
  const { data: account } = useSuspenseQuery(accountQuery);
  const { data: directory } = useSuspenseQuery(directoryQuery);
  const search = Route.useSearch();
  const [university, setUniversity] = useState(search.university || "all");
  const [busy, setBusy] = useState(false);
  const create = useServerFn(newThread);
  const navigate = useNavigate();
  const qc = useQueryClient();
  async function start() {
    setBusy(true);
    try {
      const thread = await create({
        data: { universityId: university === "all" ? null : university },
      });
      await qc.invalidateQueries({ queryKey: ["account"] });
      await navigate({ to: "/chat/$threadId", params: { threadId: thread.id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not start conversation.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="content-wrap">
      <div className="mx-auto max-w-2xl py-8">
        <BrandMark className="mb-6 size-14 text-primary" />
        <div className="mb-3 text-[10px] tracking-widest text-primary">UNI-GUIDE AI</div>
        <h1 className="text-3xl font-bold">What’s on your mind?</h1>
        <p className="mt-4 text-sm leading-6 text-muted-foreground">
          A little clarity goes a long way. Ask about university life, and get answers grounded in
          official information.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <select
            aria-label="Select university for conversation"
            value={university}
            onChange={(e) => setUniversity(e.target.value)}
            className="filter-select min-w-0 flex-1 text-sm"
          >
            <option value="all">All universities</option>
            {directory.universities.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
          <Button className="h-11" onClick={start} disabled={busy}>
            <Plus />
            {busy ? "Starting…" : "New conversation"}
            <ArrowUpRight />
          </Button>
        </div>
        <section className="mt-12">
          <h2 className="mb-5 text-sm font-semibold">Your conversations</h2>
          {account.threads.length ? (
            <div>
              {account.threads.map((t) => (
                <Button
                  asChild
                  key={t.id}
                  variant="ghost"
                  className="mb-2 h-auto min-h-14 w-full justify-start border-b border-border py-3"
                >
                  <Link to="/chat/$threadId" params={{ threadId: t.id }}>
                    <MessageSquare className="text-primary" />
                    <span className="min-w-0 flex-1 truncate text-left">{t.title}</span>
                    <span className="text-[10px] text-muted-foreground">
                      {new Date(t.updated_at).toLocaleDateString()}
                    </span>
                  </Link>
                </Button>
              ))}
            </div>
          ) : (
            <div className="border-t border-border py-9 text-sm text-muted-foreground">
              No conversations yet. Your first question is a great place to start.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
