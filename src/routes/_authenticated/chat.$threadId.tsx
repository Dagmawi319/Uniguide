import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, validateUIMessages, type UIMessage } from "ai";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, Copy, ArrowLeft, ExternalLink, ShieldCheck, RotateCcw } from "lucide-react";
import { threadQuery, accountQuery, directoryQuery } from "@/lib/queries";
import { newThread, deleteThread } from "@/lib/data.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/brand";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageContent,
  MessageResponse,
  MessageActions,
  MessageAction,
} from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { pageHead } from "@/lib/head";
import { toast } from "sonner";
export const Route = createFileRoute("/_authenticated/chat/$threadId")({
  head: () =>
    pageHead(
      "University conversation",
      "Your private university conversation with sources and current published information.",
    ),
  loader: async ({ context, params }) => {
    const [loaded] = await Promise.all([
      context.queryClient.ensureQueryData(threadQuery(params.threadId)),
      context.queryClient.ensureQueryData(accountQuery),
      context.queryClient.ensureQueryData(directoryQuery),
    ]);
    return {
      initialMessages: loaded.messages.length
        ? await validateUIMessages({ messages: loaded.messages })
        : [],
    };
  },
  component: ThreadPage,
});
function ThreadPage() {
  const { threadId } = Route.useParams();
  const { initialMessages } = Route.useLoaderData();
  return <ThreadChat key={threadId} threadId={threadId} initialMessages={initialMessages} />;
}
function ThreadChat({
  threadId,
  initialMessages,
}: {
  threadId: string;
  initialMessages: UIMessage[];
}) {
  const { data: account } = useSuspenseQuery(accountQuery);
  const { data: directory } = useSuspenseQuery(directoryQuery);
  const { data: loaded } = useSuspenseQuery(threadQuery(threadId));
  const create = useServerFn(newThread);
  const remove = useServerFn(deleteThread);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [input, setInput] = useState("");
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        headers: async () => {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          return session ? { Authorization: `Bearer ${session.access_token}` } : {};
        },
      }),
    [],
  );
  const { messages, sendMessage, status, error, stop, regenerate } = useChat({
    id: threadId,
    messages: initialMessages,
    transport,
    onFinish: () => {
      qc.invalidateQueries({ queryKey: ["account"] });
      qc.invalidateQueries({ queryKey: ["thread", threadId] });
    },
  });
  useEffect(() => {
    if (status === "ready" || status === "submitted") inputRef.current?.focus();
  }, [status, threadId]);
  async function start(universityId: string | null = loaded.thread.university_id) {
    try {
      const t = await create({ data: { universityId } });
      await qc.invalidateQueries({ queryKey: ["account"] });
      await navigate({ to: "/chat/$threadId", params: { threadId: t.id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not start chat.");
    }
  }
  async function erase(id: string) {
    if (!window.confirm("Delete this conversation and all its messages?")) return;
    try {
      await remove({ data: { id } });
      await qc.invalidateQueries({ queryKey: ["account"] });
      if (id === threadId) await navigate({ to: "/chat" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete chat.");
    }
  }
  function submit(text: string) {
    if (!text.trim() || status === "streaming" || status === "submitted") return;
    setInput("");
    sendMessage({ text });
    inputRef.current?.focus();
  }
  const university = directory.universities.find((u) => u.id === loaded.thread.university_id);
  return (
    <div className="chat-surface">
      <aside className="chat-thread-list">
        <Button className="mb-7 w-full" variant="outline" onClick={() => start()}>
          <Plus /> New conversation
        </Button>
        <p className="mb-3 text-[10px] tracking-widest text-muted-foreground">YOUR CONVERSATIONS</p>
        <div className="space-y-2">
          {account.threads.map((t) => (
            <div key={t.id} className="flex items-center gap-1">
              <Link
                to="/chat/$threadId"
                params={{ threadId: t.id }}
                className={`min-w-0 flex-1 rounded-md p-3 text-xs ${threadId === t.id ? "bg-accent text-primary" : "text-muted-foreground"}`}
              >
                <span className="block truncate">{t.title}</span>
              </Link>
              <Button
                variant="ghost"
                size="icon-xs"
                title="Delete conversation"
                onClick={() => erase(t.id)}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
        </div>
      </aside>
      <main className="chat-window">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-center gap-3">
            <BrandMark className="size-8 text-primary" />
            <div>
              <h1 className="text-sm font-semibold">Uni-Guide AI</h1>
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                {university?.name || "All universities"}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="icon-sm"
              title="Delete this conversation"
              onClick={() => erase(threadId)}
            >
              <Trash2 />
            </Button>
            <Button variant="ghost" size="icon-sm" title="New conversation" onClick={() => start()}>
              <Plus />
            </Button>
            <Button variant="ghost" size="icon-sm" asChild title="All conversations">
              <Link to="/chat">
                <ArrowLeft />
              </Link>
            </Button>
          </div>
        </div>
        {!messages.length ? (
          <div className="chat-welcome">
            <div className="mb-4 text-xs text-primary">A GUIDE FOR YOUR NEXT CHAPTER</div>
            <h2 className="mb-4 text-3xl font-bold">Let’s find some clarity.</h2>
            <p className="text-sm leading-6 text-muted-foreground">
              What would you like to know about {university?.name || "university life"}?
            </p>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {[
                university
                  ? `Tell me about ${university.name}`
                  : "Which universities can you tell me about?",
                university
                  ? `How do I apply to ${university.name}?`
                  : "How do admissions usually work?",
                university
                  ? `Where is ${university.name} located?`
                  : "Which universities are in Kenya?",
                "Where can I find official information?",
              ].map((q) => (
                <Button
                  key={q}
                  variant="outline"
                  className="h-auto min-h-14 justify-start whitespace-normal text-left text-xs"
                  onClick={() => submit(q)}
                >
                  {q}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <Conversation className="min-h-0 flex-1">
            <ConversationContent className="mx-auto w-full max-w-3xl p-5 md:p-8">
              {messages.map((m) => (
                <Message key={m.id} from={m.role}>
                  <MessageContent>
                    {m.parts.map((p, i) =>
                      p.type === "text" ? (
                        <MessageResponse key={i}>{p.text}</MessageResponse>
                      ) : p.type === "source-url" ? (
                        <a
                          key={i}
                          href={p.url}
                          rel="noreferrer"
                          target="_blank"
                          className="source-item mt-2 flex items-start gap-2 text-[11px] text-primary"
                        >
                          <ExternalLink size={13} className="mt-0.5 shrink-0" />
                          {p.title || p.url}
                        </a>
                      ) : null,
                    )}
                  </MessageContent>
                  {m.role === "assistant" && (
                    <MessageActions>
                      <MessageAction
                        tooltip="Copy answer"
                        onClick={() => {
                          navigator.clipboard.writeText(
                            m.parts
                              .filter((p) => p.type === "text")
                              .map((p) => p.text)
                              .join("\n"),
                          );
                          toast.success("Answer copied.");
                        }}
                      >
                        <Copy />
                      </MessageAction>
                    </MessageActions>
                  )}
                </Message>
              ))}
              {status === "submitted" && (
                <Shimmer className="text-sm">Checking official university information…</Shimmer>
              )}
            </ConversationContent>
            <ConversationScrollButton />
          </Conversation>
        )}
        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 px-5 py-2 text-xs text-destructive"
          >
            <p>The answer could not finish. Your question remains in this conversation.</p>
            <Button variant="outline" size="sm" onClick={() => void regenerate()}>
              <RotateCcw /> Retry answer
            </Button>
          </div>
        )}
        <div className="mx-auto w-full max-w-3xl shrink-0 px-5 pb-5 pt-2">
          <PromptInput onSubmit={({ text }) => submit(text)}>
            <PromptInputTextarea
              ref={inputRef}
              autoFocus
              value={input}
              onChange={(e) => setInput(e.target.value)}
              aria-label="Ask Uni-Guide a question"
              placeholder="Ask about university life…"
              maxLength={4000}
            />
            <PromptInputFooter>
              <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <ShieldCheck size={12} /> Grounded in published information
              </span>
              <PromptInputSubmit
                status={status}
                onStop={stop}
                disabled={!input.trim() && status !== "streaming" && status !== "submitted"}
              />
            </PromptInputFooter>
          </PromptInput>
          <p className="mt-2 text-center text-[9px] text-muted-foreground">
            Important decisions deserve a second check. Always review the official source.
          </p>
        </div>
      </main>
    </div>
  );
}
