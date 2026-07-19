import { createFileRoute, redirect } from "@tanstack/react-router";

// Legacy path from when this page was chart-first. Prefer /readiness.
export const Route = createFileRoute("/radar")({
  beforeLoad: () => {
    throw redirect({
      to: "/readiness",
      replace: true,
    });
  },
});
