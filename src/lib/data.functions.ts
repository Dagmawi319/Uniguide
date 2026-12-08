import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { z } from "zod";

export const getDirectory = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const client = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
  const [universities, records] = await Promise.all([
    client.from("universities").select("*").eq("published", true).order("name").limit(100),
    client
      .from("knowledge_records")
      .select("id,university_id,title,category,content,source_title,source_url,updated_at,status")
      .eq("status", "published")
      .order("updated_at", { ascending: false })
      .limit(500),
  ]);
  if (universities.error || records.error)
    throw new Error("University information could not be loaded. Please try again.");
  return { universities: universities.data, records: records.data };
});

export const getAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [profile, roles, threads] = await Promise.all([
      context.supabase.from("profiles").select("*").eq("id", context.userId).maybeSingle(),
      context.supabase.from("user_roles").select("*").eq("user_id", context.userId),
      context.supabase
        .from("threads")
        .select("*")
        .eq("user_id", context.userId)
        .order("updated_at", { ascending: false }),
    ]);
    if (profile.error || roles.error || threads.error)
      throw new Error("Your account could not be loaded.");
    return { profile: profile.data, roles: roles.data ?? [], threads: threads.data ?? [] };
  });

export const newThread = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ universityId: z.string().uuid().nullable() }))
  .handler(async ({ context, data }) => {
    const { data: thread, error } = await context.supabase
      .from("threads")
      .insert({ user_id: context.userId, university_id: data.universityId })
      .select()
      .single();
    if (error) throw new Error("Could not create your conversation.");
    return thread;
  });

export const getThread = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const [thread, messages] = await Promise.all([
      context.supabase
        .from("threads")
        .select("*")
        .eq("id", data.id)
        .eq("user_id", context.userId)
        .single(),
      context.supabase
        .from("messages")
        .select("ui_message")
        .eq("thread_id", data.id)
        .eq("user_id", context.userId)
        .order("created_at"),
    ]);
    if (thread.error || messages.error) throw new Error("This conversation is not available.");
    return { thread: thread.data, messages: messages.data.map((m) => m.ui_message) };
  });

export const deleteThread = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("threads")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error("Could not delete the conversation.");
    return { ok: true };
  });

export const getAdminData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const roles = await context.supabase
      .from("user_roles")
      .select("*")
      .eq("user_id", context.userId);
    if (roles.error || !roles.data?.some((r) => r.role !== "student"))
      return { authorized: false, universities: [], records: [], assignments: [] };
    const [universities, records, assignments] = await Promise.all([
      context.supabase.from("universities").select("*").order("name"),
      context.supabase
        .from("knowledge_records")
        .select("*")
        .order("updated_at", { ascending: false }),
      roles.data.some((r) => r.role === "super_admin")
        ? context.supabase.from("user_roles").select("*")
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (universities.error || records.error || assignments.error)
      throw new Error("Administrator information could not be loaded.");
    return {
      authorized: true,
      universities: universities.data ?? [],
      records: records.data ?? [],
      assignments: assignments.data ?? [],
    };
  });

const knowledgeSchema = z.object({
  id: z.string().uuid().optional(),
  university_id: z.string().uuid(),
  title: z.string().min(1).max(200),
  category: z.string().min(1),
  content: z.string().min(1).max(16000),
  source_title: z.string().min(1).max(200),
  source_url: z
    .string()
    .url()
    .refine((s) => s.startsWith("https://")),
  status: z.enum(["draft", "published", "archived"]),
});
export const saveKnowledge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(knowledgeSchema)
  .handler(async ({ context, data }) => {
    const { data: allowed, error: roleError } = await context.supabase.rpc("manages_university", {
      _user_id: context.userId,
      _university_id: data.university_id,
    });
    if (roleError || !allowed)
      throw new Error("Only an assigned university administrator can edit this information.");
    const { generateEmbeddings } = await import("@lovable.dev/ai-gateway");
    const embeddings = await generateEmbeddings({
      model: "google/gemini-embedding-2",
      input: `${data.title}\n${data.category}\n${data.content}`,
    });
    const embedding = embeddings.data[0]?.embedding;
    if (!Array.isArray(embedding))
      throw new Error("Information could not be indexed. Your changes have not been saved.");
    const { id: recordId, ...fields } = data;
    const payload = { ...fields, embedding, updated_by: context.userId };
    const result = data.id
      ? await context.supabase
          .from("knowledge_records")
          .update(payload)
          .eq("id", data.id)
          .eq("university_id", data.university_id)
      : await context.supabase
          .from("knowledge_records")
          .insert({ ...payload, created_by: context.userId });
    if (result.error) throw new Error("Could not save the university information.");
    return { ok: true };
  });

export const saveUniversity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      id: z.string().uuid().optional(),
      name: z.string().min(1),
      slug: z.string().regex(/^[a-z0-9-]+$/),
      city: z.string(),
      country: z.string(),
      institution_type: z.enum(["Public", "Private"]),
      description: z.string(),
      website: z.string().url(),
      source_url: z.string().url(),
      published: z.boolean(),
    }),
  )
  .handler(async ({ context, data }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "super_admin",
    });
    if (role.error || !role.data)
      throw new Error("Only a super administrator can manage universities.");
    const { id, ...fields } = data;
    const result = id
      ? await context.supabase.from("universities").update(fields).eq("id", id)
      : await context.supabase.from("universities").insert(fields);
    if (result.error)
      throw new Error("Could not save this university. Check that its URL name is unique.");
    return { ok: true };
  });

export const assignAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ user_id: z.string().uuid(), university_id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "super_admin",
    });
    if (role.error || !role.data)
      throw new Error("Only a super administrator can assign administrators.");
    const { error } = await context.supabase
      .from("user_roles")
      .insert({ ...data, role: "university_admin" });
    if (error)
      throw new Error(
        "Could not assign this account. Confirm that the user ID exists and is not already assigned.",
      );
    return { ok: true };
  });
