import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ExternalLink, MessageSquare, Scale, X } from "lucide-react";
import { directoryQuery } from "@/lib/queries";
import { pageHead } from "@/lib/head";
import { categories } from "@/lib/knowledge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/compare")({
  validateSearch: (search: Record<string, unknown>): { ids?: string } =>
    typeof search["ids"] === "string" ? { ids: search["ids"] } : {},
  head: () =>
    pageHead(
      "Compare universities",
      "Compare universities side by side using their official published information.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(directoryQuery),
  component: Compare,
});

function Compare() {
  const { data } = useSuspenseQuery(directoryQuery);
  const navigate = Route.useNavigate();
  const { ids } = Route.useSearch();
  const chosen = (ids ? ids.split(",") : [])
    .map((id) => data.universities.find((u) => u.id === id))
    .filter((u): u is NonNullable<typeof u> => !!u)
    .slice(0, 3);
  const setIds = (list: string[]) =>
    navigate({ to: ".", search: list.length ? { ids: list.join(",") } : {} });
  const available = data.universities.filter((u) => !chosen.some((c) => c.id === u.id));
  const rows: [string, (u: (typeof chosen)[number]) => React.ReactNode][] = [
    ["Location", (u) => `${u.city}, ${u.country}`],
    ["Type", (u) => `${u.institution_type} university`],
    ["About", (u) => u.description],
    ...categories.map(
      (c) =>
        [
          c,
          (u: (typeof chosen)[number]) => {
            const r = data.records.find((x) => x.university_id === u.id && x.category === c);
            return r ? (
              <span>
                {r.content.slice(0, 220)}
                {r.content.length > 220 ? "…" : ""}
              </span>
            ) : (
              <span className="text-muted-foreground/60">Not published yet</span>
            );
          },
        ] as [string, (u: (typeof chosen)[number]) => React.ReactNode],
    ),
  ];
  return (
    <div className="content-wrap">
      <div className="mb-2 text-[10px] font-semibold tracking-widest text-primary">
        SIDE BY SIDE
      </div>
      <h1 className="text-3xl font-bold">Compare universities</h1>
      <p className="mt-3 max-w-xl text-sm text-muted-foreground">
        Pick up to three universities. Only official, published information is shown.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {chosen.map((u) => (
          <span key={u.id} className="compare-chip">
            {u.name}
            <button
              aria-label={`Remove ${u.name}`}
              onClick={() => setIds(chosen.filter((c) => c.id !== u.id).map((c) => c.id))}
            >
              <X size={13} />
            </button>
          </span>
        ))}
        {chosen.length < 3 && (
          <select
            aria-label="Add a university to compare"
            className="filter-select text-xs"
            value=""
            onChange={(e) => e.target.value && setIds([...chosen.map((c) => c.id), e.target.value])}
          >
            <option value="">+ Add university</option>
            {available.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        )}
      </div>
      {chosen.length ? (
        <div className="mt-8 overflow-x-auto">
          <table className="compare-table">
            <thead>
              <tr>
                <th />
                {chosen.map((u) => (
                  <th key={u.id}>
                    <Link
                      to="/universities/$slug"
                      params={{ slug: u.slug }}
                      className="font-heading text-base font-bold"
                    >
                      {u.name}
                    </Link>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button asChild size="xs" variant="outline">
                        <a href={u.website} target="_blank" rel="noreferrer">
                          Website <ExternalLink />
                        </a>
                      </Button>
                      <Button asChild size="xs" variant="ghost">
                        <Link to="/chat" search={{ university: u.id }}>
                          <MessageSquare /> Ask
                        </Link>
                      </Button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, cell]) => (
                <tr key={label}>
                  <td className="compare-label">{label}</td>
                  {chosen.map((u) => (
                    <td key={u.id}>{cell(u)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="py-16 text-center">
          <Scale className="mx-auto mb-4 text-muted-foreground" size={34} />
          <h2 className="font-semibold">Choose universities to compare</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Add two or three universities above to see them side by side.
          </p>
        </div>
      )}
    </div>
  );
}
