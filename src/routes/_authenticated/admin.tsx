import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  ShieldCheck,
  Plus,
  FileText,
  Building2,
  Users,
  Pencil,
  Check,
  X,
  ExternalLink,
} from "lucide-react";
import { adminQuery, accountQuery } from "@/lib/queries";
import { saveKnowledge, saveUniversity, assignAdmin } from "@/lib/data.functions";
import { categories, canManageKnowledge } from "@/lib/knowledge";
import { pageHead } from "@/lib/head";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { Database } from "@/integrations/supabase/types";
import { toast } from "sonner";
type Knowledge = Database["public"]["Tables"]["knowledge_records"]["Row"];
type University = Database["public"]["Tables"]["universities"]["Row"];
export const Route = createFileRoute("/_authenticated/admin")({
  head: () =>
    pageHead(
      "Administration",
      "Manage official university information and university administrator assignments.",
    ),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(adminQuery),
      context.queryClient.ensureQueryData(accountQuery),
    ]),
  component: Admin,
});
function Admin() {
  const { data } = useSuspenseQuery(adminQuery);
  const { data: account } = useSuspenseQuery(accountQuery);
  const qc = useQueryClient();
  const [tab, setTab] = useState("Knowledge base");
  const [editor, setEditor] = useState<"knowledge" | "university" | "assignment" | null>(null);
  const [record, setRecord] = useState<Knowledge | null>(null);
  const [university, setUniversity] = useState<University | null>(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const saveRecord = useServerFn(saveKnowledge);
  const saveUni = useServerFn(saveUniversity);
  const assign = useServerFn(assignAdmin);
  const superAdmin = account.roles.some((r) => r.role === "super_admin");
  const managed = data.universities.filter((u) => canManageKnowledge(account.roles, u.id));
  const records = data.records.filter(
    (r) =>
      canManageKnowledge(account.roles, r.university_id) &&
      (filter === "all" || r.university_id === filter) &&
      `${r.title} ${r.category}`.toLowerCase().includes(search.toLowerCase()),
  );
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const s = (key: string) => String(form.get(key) || "");
    setBusy(true);
    try {
      if (editor === "knowledge")
        await saveRecord({
          data: {
            ...(record ? { id: record.id } : {}),
            university_id: s("university_id"),
            title: s("title"),
            category: s("category"),
            content: s("content"),
            source_title: s("source_title"),
            source_url: s("source_url"),
            status:
              s("status") === "published"
                ? "published"
                : s("status") === "archived"
                  ? "archived"
                  : "draft",
          },
        });
      if (editor === "university")
        await saveUni({
          data: {
            ...(university ? { id: university.id } : {}),
            name: s("name"),
            slug: s("slug"),
            city: s("city"),
            country: s("country"),
            institution_type: s("institution_type") === "Private" ? "Private" : "Public",
            description: s("description"),
            website: s("website"),
            source_url: s("source_url"),
            published: form.get("published") === "on",
          },
        });
      if (editor === "assignment")
        await assign({ data: { user_id: s("user_id"), university_id: s("university_id") } });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["admin"] }),
        qc.invalidateQueries({ queryKey: ["directory"] }),
      ]);
      setEditor(null);
      toast.success("Saved. Published information is available to the assistant immediately.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }
  if (!data.authorized)
    return (
      <div className="content-wrap">
        <ShieldCheck className="mb-6 text-primary" size={35} />
        <h1 className="text-2xl font-bold">Administrator access required</h1>
        <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">
          Your account is not assigned an administrator role. A platform owner can assign you to a
          university.
        </p>
        <div className="mt-6 text-xs text-muted-foreground">
          Your account ID{" "}
          <code className="mt-2 block select-all text-foreground">{account.profile?.id}</code>
        </div>
      </div>
    );
  return (
    <div className="content-wrap">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 text-[10px] tracking-widest text-primary">
            {superAdmin ? "PLATFORM ADMINISTRATION" : "UNIVERSITY WORKSPACE"}
          </div>
          <h1 className="text-3xl font-bold">Information that makes a difference.</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Keep your university’s information current, clear, and connected to its source.
          </p>
        </div>
        <ShieldCheck size={30} className="text-primary" />
      </div>
      <div className="grid gap-5 border-y border-border py-6 sm:grid-cols-3">
        {[
          [Building2, "Universities", data.universities.length],
          [FileText, "Published records", records.filter((r) => r.status === "published").length],
          [Pencil, "Draft records", records.filter((r) => r.status === "draft").length],
        ].map(([Icon, title, count], i) => {
          const I = Icon as typeof Building2;
          return (
            <div key={i} className="flex items-center gap-4">
              <I className="text-primary" size={23} />
              <div className="text-xs text-muted-foreground">
                {String(title)}
                <div className="mt-2 text-2xl font-semibold text-foreground">{String(count)}</div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="my-7 flex flex-wrap gap-3 border-b border-border pb-3">
        {["Knowledge base", ...(superAdmin ? ["Universities", "Administrators"] : [])].map((t) => (
          <Button key={t} variant={tab === t ? "secondary" : "ghost"} onClick={() => setTab(t)}>
            {t}
          </Button>
        ))}
      </div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-semibold">{tab}</h2>
        {tab === "Knowledge base" && managed.length > 0 ? (
          <Button
            onClick={() => {
              setRecord(null);
              setEditor("knowledge");
            }}
          >
            <Plus /> Add information
          </Button>
        ) : tab === "Universities" ? (
          <Button
            onClick={() => {
              setUniversity(null);
              setEditor("university");
            }}
          >
            <Plus /> Add university
          </Button>
        ) : tab === "Administrators" ? (
          <Button onClick={() => setEditor("assignment")}>
            <Plus /> Assign administrator
          </Button>
        ) : null}
      </div>
      {tab === "Knowledge base" && (
        <>
          <div className="mb-6 flex flex-wrap gap-3">
            <input
              aria-label="Search knowledge"
              className="filter-select min-w-0 flex-1 text-xs"
              placeholder="Search information records…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              aria-label="Filter knowledge by university"
              className="filter-select text-xs"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">All assigned universities</option>
              {managed.map((u) => (
                <option value={u.id} key={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          {records.length ? (
            <div>
              {records.map((r) => (
                <div
                  key={r.id}
                  className="knowledge-row flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="mb-2 text-[10px] text-primary">
                      {r.category} · {data.universities.find((u) => u.id === r.university_id)?.name}
                    </div>
                    <h3 className="text-sm font-semibold">{r.title}</h3>
                    <p className="mt-2 text-[10px] text-muted-foreground">
                      {r.status} · Record updated {new Date(r.updated_at).toLocaleString()}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setRecord(r);
                      setEditor("knowledge");
                    }}
                  >
                    <Pencil /> Edit
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-14 text-sm leading-6 text-muted-foreground">
              {managed.length
                ? "No information records yet. Add an official source and publish your first record."
                : "You are not assigned to edit a university. Super administrators can assign themselves explicitly under Administrators; platform ownership does not automatically grant content editing rights."}
            </div>
          )}
        </>
      )}
      {tab === "Universities" &&
        data.universities.map((u) => (
          <div key={u.id} className="knowledge-row flex items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold">{u.name}</h3>
              <p className="mt-2 text-xs text-muted-foreground">
                {u.city}, {u.country} · {u.published ? "Published" : "Draft"}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setUniversity(u);
                setEditor("university");
              }}
            >
              <Pencil /> Edit
            </Button>
          </div>
        ))}
      {tab === "Administrators" && (
        <>
          <div className="mb-6 text-xs text-muted-foreground">
            Account ID: <code className="break-all select-all">{account.profile?.id}</code>
          </div>
          {data.assignments.length ? (
            data.assignments.map((a) => (
              <div className="knowledge-row" key={a.id}>
                <div className="flex items-center gap-2 text-sm">
                  <Users size={16} className="text-primary" />
                  {a.role.replaceAll("_", " ")}
                </div>
                <code className="mt-2 block break-all text-[11px] text-muted-foreground">
                  {a.user_id}
                </code>
                <p className="mt-2 text-xs">
                  {data.universities.find((u) => u.id === a.university_id)?.name || "Platform"}
                </p>
              </div>
            ))
          ) : (
            <p className="py-10 text-sm text-muted-foreground">
              No university administrators assigned yet.
            </p>
          )}
        </>
      )}
      <Dialog
        open={editor !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setEditor(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto px-4 sm:px-6">
          <DialogTitle>
            {editor === "knowledge"
              ? record
                ? "Edit university information"
                : "Add university information"
              : editor === "university"
                ? university
                  ? "Edit university"
                  : "Add university"
                : "Assign university administrator"}
          </DialogTitle>
          <form onSubmit={submit} className="mt-3 space-y-4">
            {editor === "knowledge" && (
              <>
                <label className="form-field">
                  University
                  <select
                    name="university_id"
                    required
                    defaultValue={record?.university_id || managed[0]?.id}
                  >
                    {managed.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  Title
                  <input name="title" defaultValue={record?.title} maxLength={200} required />
                </label>
                <label className="form-field">
                  Category
                  <select name="category" defaultValue={record?.category || "Overview"}>
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  Official information
                  <textarea
                    name="content"
                    rows={7}
                    defaultValue={record?.content}
                    maxLength={16000}
                    required
                  />
                </label>
                <label className="form-field">
                  Source title
                  <input name="source_title" defaultValue={record?.source_title} required />
                </label>
                <label className="form-field">
                  Official source URL
                  <input
                    name="source_url"
                    type="url"
                    placeholder="https://"
                    defaultValue={record?.source_url}
                    required
                  />
                </label>
                <label className="form-field">
                  Status
                  <select name="status" defaultValue={record?.status || "draft"}>
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </label>
              </>
            )}
            {editor === "university" && (
              <>
                <label className="form-field">
                  University name
                  <input name="name" defaultValue={university?.name} required />
                </label>
                <label className="form-field">
                  URL name
                  <input
                    name="slug"
                    defaultValue={university?.slug}
                    placeholder="university-name"
                    pattern="[a-z0-9-]+"
                    required
                  />
                </label>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="form-field">
                    City
                    <input name="city" defaultValue={university?.city} required />
                  </label>
                  <label className="form-field">
                    Country
                    <input name="country" defaultValue={university?.country} required />
                  </label>
                </div>
                <label className="form-field">
                  Type
                  <select
                    name="institution_type"
                    defaultValue={university?.institution_type || "Public"}
                  >
                    <option>Public</option>
                    <option>Private</option>
                  </select>
                </label>
                <label className="form-field">
                  About
                  <textarea
                    name="description"
                    rows={3}
                    defaultValue={university?.description}
                    required
                  />
                </label>
                <label className="form-field">
                  Official website
                  <input type="url" name="website" defaultValue={university?.website} required />
                </label>
                <label className="form-field">
                  Source URL
                  <input
                    type="url"
                    name="source_url"
                    defaultValue={university?.source_url}
                    required
                  />
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="published"
                    defaultChecked={university?.published || false}
                  />{" "}
                  Publish university
                </label>
              </>
            )}
            {editor === "assignment" && (
              <>
                <label className="form-field">
                  Account ID
                  <input name="user_id" placeholder="Account UUID" required />
                </label>
                <label className="form-field">
                  University
                  <select name="university_id" required>
                    {data.universities.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            <div className="flex justify-end gap-3 pt-3">
              <Button
                variant="outline"
                type="button"
                disabled={busy}
                onClick={() => setEditor(null)}
              >
                <X />
                Cancel
              </Button>
              <Button disabled={busy} type="submit">
                <Check />
                {busy ? "Saving and indexing…" : "Save changes"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
