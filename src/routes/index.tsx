import { createFileRoute } from "@tanstack/react-router";
import { Discovery } from "@/components/discovery";
import { directoryQuery } from "@/lib/queries";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Discover your next chapter",
      "Explore universities and get reliable, source-aware university information with Uni-Guide.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(directoryQuery),
  component: () => <Discovery />,
});
