import { createFileRoute } from "@tanstack/react-router";
import { Discovery } from "@/components/discovery";
import { directoryQuery } from "@/lib/queries";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/universities/")({
  head: () =>
    pageHead(
      "Universities",
      "Browse university profiles, official information, and university-specific answers.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(directoryQuery),
  component: () => <Discovery full />,
});
