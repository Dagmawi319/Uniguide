import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, MapPin, ExternalLink, MessageSquare, BookOpen } from "lucide-react";
import { directoryQuery } from "@/lib/queries";
import { pageHead } from "@/lib/head";
import { categories } from "@/lib/knowledge";
import { Button } from "@/components/ui/button";
import { universityPhoto } from "@/components/discovery";
export const Route = createFileRoute("/universities/$slug")({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(directoryQuery);
    const university = data.universities.find((u) => u.slug === params.slug);
    if (!university) throw notFound();
    return university;
  },
  head: ({ loaderData }) =>
    pageHead(
      loaderData?.name ?? "University",
      `Explore official information about ${loaderData?.name ?? "this university"} with Uni-Guide.`,
    ),
  component: UniversityProfile,
});
function UniversityProfile() {
  const u = Route.useLoaderData();
  const { data } = useSuspenseQuery(directoryQuery);
  const [category, setCategory] = useState("Overview");
  const records = data.records.filter((r) => r.university_id === u.id && r.category === category);
  return (
    <div className="content-wrap">
      <Link
        to="/universities"
        className="mb-7 flex items-center gap-2 text-xs text-muted-foreground"
      >
        <ArrowLeft size={15} /> All universities
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-6">
        <div>
          <div className="mb-3 flex items-center gap-2 text-xs text-primary">
            <MapPin size={14} />
            {u.city}, {u.country} · {u.institution_type}
          </div>
          <h1 className="text-3xl font-bold">{u.name}</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">{u.description}</p>
        </div>
        <Button asChild>
          <Link to="/chat" search={{ university: u.id }}>
            <MessageSquare /> Ask about this university
          </Link>
        </Button>
      </div>
      {universityPhoto(u.slug) && (
        <img
          src={universityPhoto(u.slug) || ""}
          className="mt-8 max-h-72 w-full rounded-md object-cover"
          alt={
            u.slug === "kenyatta-university"
              ? "Kenyatta University Mombasa campus"
              : "University of Nairobi students"
          }
        />
      )}
      <div className="mt-5 text-xs text-muted-foreground">
        <a
          href={u.website}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 text-primary"
        >
          Official website <ExternalLink size={12} />
        </a>
        <Link
          to="/compare"
          search={{ ids: u.id }}
          className="ml-5 inline-flex items-center gap-2 text-primary"
        >
          Compare with others
        </Link>
      </div>
      <div className="mt-8 flex gap-2 overflow-x-auto border-b border-border pb-3">
        {categories.map((c) => (
          <Button
            key={c}
            variant={category === c ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setCategory(c)}
          >
            {c}
            {data.records.some((r) => r.university_id === u.id && r.category === c) && (
              <span className="size-1.5 rounded-full bg-primary" />
            )}
          </Button>
        ))}
      </div>
      <section className="mt-6">
        <h2 className="text-xl font-semibold">{category}</h2>
        {records.length ? (
          records.map((r) => (
            <article key={r.id} className="knowledge-row">
              <h3 className="mb-3 font-semibold">{r.title}</h3>
              <p className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                {r.content}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-4 text-xs">
                <a
                  href={r.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 text-primary"
                >
                  {r.source_title}
                  <ExternalLink size={12} />
                </a>
                <span className="text-muted-foreground">
                  Record updated {new Date(r.updated_at).toLocaleDateString()}
                </span>
              </div>
            </article>
          ))
        ) : (
          <div className="py-12">
            <BookOpen className="mb-4 text-muted-foreground" size={28} />
            <h3 className="text-base font-medium">
              No published {category.toLowerCase()} information yet
            </h3>
            <p className="mt-2 max-w-lg text-sm text-muted-foreground">
              This university’s administrator can publish official information here. For now, check
              the university’s official website.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
