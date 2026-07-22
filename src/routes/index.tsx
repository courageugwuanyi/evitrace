import { createFileRoute } from "@tanstack/react-router";
import { homeRouteHead, validateHomeSearch } from "@/features/home/shell/route-config";
import { HomeIndexRedirect } from "@/features/home/shell/home-index-redirect";
import { HomeRouteApp } from "@/features/home/shell/home-route-app";
import { getServerSessionHint } from "@/lib/api/session-hint.functions";

export const Route = createFileRoute("/")({
  validateSearch: validateHomeSearch,
  head: homeRouteHead,
  // Read the session cookie during SSR so signed-in refreshes render a blank
  // shell (no landing flash) while logged-out visitors and crawlers still get the
  // server-rendered marketing landing. The value is serialized to the client, so
  // the first hydration render matches the server (no hydration mismatch).
  loader: async () => await getServerSessionHint(),
  component: HomeIndexRoute,
});

function HomeIndexRoute() {
  const { tab, section, action } = Route.useSearch();
  const { hasSession } = Route.useLoaderData();
  return (
    <HomeIndexRedirect search={{ tab, section, action }}>
      {(openCaptureOnLoad) => (
        <HomeRouteApp
          activeTab="dashboard"
          openCaptureOnLoad={openCaptureOnLoad}
          landingWhileLoading
          initialHasSession={hasSession}
        />
      )}
    </HomeIndexRedirect>
  );
}
