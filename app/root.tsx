// Global styles come first, so component styles can override them.
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import "@fontsource-variable/space-grotesk/index.css";
import "./ui/tokens.css";
import "./ui/base.css";
import { useState, type ReactNode } from "react";
import {
  data,
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useMatches,
  useRouteLoaderData,
  type ShouldRevalidateFunctionArgs,
} from "react-router";
import type { Route } from "./+types/root";
import { configContext } from "./core/config.server";
import { parseTheme, themeCookie, type ThemeChoice } from "./core/theme";
import { loadViewer } from "./core/viewer.server";
import { ThemeContext } from "./core/theme-context";
import { notificationsPath } from "./features/notifications/notifications";
import { editProfilePath, photoPath } from "./features/profile/profile";
import type { PageHandle } from "./shell/page-handle";
import { Shell } from "./shell/shell";
import { Message, NotFoundMessage } from "./ui/message";

export const links: Route.LinksFunction = () => [
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
];

export async function loader({ request, context }: Route.LoaderArgs) {
  const config = context.get(configContext);
  const { viewer, headers } = await loadViewer(request, config);
  return data(
    {
      viewer,
      theme: parseTheme(request.headers.get("Cookie")),
      playStoreUrl: config.playStoreUrl,
      origin: new URL(request.url).origin,
      year: new Date().getFullYear(),
    },
    { headers },
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const root = useRouteLoaderData<typeof loader>("root");
  const theme = root?.theme ?? "system";
  return (
    <html lang="en" data-theme={theme} suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {root && <meta property="og:image" content={`${root.origin}/share-image.jpg`} />}
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

function SiteShell({ page, children }: { page?: PageHandle; children: ReactNode }) {
  const root = useRouteLoaderData<typeof loader>("root");
  const [theme, setTheme] = useState<ThemeChoice>(root?.theme ?? "system");

  const changeTheme = (choice: ThemeChoice) => {
    document.cookie = themeCookie(choice);
    document.documentElement.dataset.theme = choice;
    setTheme(choice);
  };

  return (
    <Shell
      viewer={root?.viewer ?? null}
      playStoreUrl={root?.playStoreUrl ?? null}
      year={root?.year ?? new Date().getFullYear()}
      theme={theme}
      onThemeChange={changeTheme}
      standalone={page?.standalone}
      hideFooter={page?.hideFooter}
    >
      <ThemeContext value={{ theme, onThemeChange: changeTheme }}>{children}</ThemeContext>
    </Shell>
  );
}

// The theme is set on <html> directly, and signing in or out loads a new page, so the root loader
// only has something new to say after a member saves their name or photo, or about what's unread.
export function shouldRevalidate({ formAction, nextUrl }: ShouldRevalidateFunctionArgs) {
  return (
    [editProfilePath, photoPath, notificationsPath].includes(formAction ?? "") ||
    nextUrl.pathname === notificationsPath
  );
}

export default function App() {
  const page = useMatches().at(-1)?.handle as PageHandle | undefined;
  return (
    <SiteShell page={page}>
      <Outlet />
    </SiteShell>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return (
    <SiteShell>
      <title>
        {notFound ? "Page not found · Android254" : "Something went wrong · Android254"}
      </title>
      {notFound ? (
        <NotFoundMessage />
      ) : (
        <Message overline="Error" title="Something went wrong">
          It&rsquo;s a problem on our side. Try again in a few minutes.
        </Message>
      )}
      {import.meta.env.DEV && error instanceof Error && <pre className="page">{error.stack}</pre>}
    </SiteShell>
  );
}
