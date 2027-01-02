import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRoute,
  useMatches,
} from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { env } from "cloudflare:workers";
import { GoogleAnalytics } from "~/components/GoogleAnalytics";
import { CITY_PRELOAD_ATTR } from "~/lib/cityPreload";
import { rootLinks, rootMeta } from "~/lib/seo";
import appCss from "~/styles.css?url";

/** A public endpoint: it takes no input. */
const getShellData = createServerFn().handler(async () => ({
  gaTrackingId: env.GA_MEASUREMENT_ID ?? "",
}));

export const Route = createRootRoute({
  loader: () => getShellData(),
  head: () => ({
    meta: rootMeta,
    links: [...rootLinks, { rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootDocument,
  errorComponent: ({ error, reset }) => {
    console.error("[root] render error:", error);
    return <ErrorPage status={500} onRetry={reset} />;
  },
  notFoundComponent: () => <ErrorPage status={404} />,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  const { gaTrackingId } = Route.useLoaderData();
  const drawsCity = useMatches().some((m) => m.staticData.cityPreload);

  return (
    <html
      lang="en"
      className="dark"
      {...(drawsCity ? { [CITY_PRELOAD_ATTR]: "" } : {})}
    >
      <head>
        <HeadContent />
      </head>
      <body className="bg-bg text-text-primary antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
        <p className="legacy-notice" role="status">
          This page is built for current browsers and you are seeing a
          simplified version. Update your browser to see it in full.
        </p>
        <GoogleAnalytics gaTrackingId={gaTrackingId} />
        <Scripts />
      </body>
    </html>
  );
}

function ErrorPage({
  status = 500,
  onRetry,
}: {
  status?: number;
  onRetry?: () => void;
}) {
  const isNotFound = status === 404;

  return (
    <main
      id="main-content"
      className="min-h-screen bg-bg flex items-center justify-center px-6"
    >
      <div className="text-center max-w-md">
        <div className="font-mono text-accent text-8xl font-bold mb-4">
          {status}
        </div>
        <h1 className="text-text-secondary text-lg mb-2">
          {isNotFound ? "Page not found" : "Something went wrong"}
        </h1>
        <p className="text-text-muted text-sm mb-8">
          {isNotFound
            ? "The page you're looking for doesn't exist or has been moved."
            : "An unexpected error occurred. Please try again later."}
        </p>
        <div className="flex items-center justify-center gap-3">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-accent/30 text-accent hover:bg-accent/10 transition-colors font-mono text-sm"
            >
              Try again
            </button>
          )}
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-accent/30 text-accent hover:bg-accent/10 transition-colors font-mono text-sm"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"
              />
            </svg>
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}

export default Outlet;
