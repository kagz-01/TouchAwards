import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
  useRouterState,
} from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { getPublicCatalog } from "@/lib/catalog/functions";
import { CatalogProvider } from "@/lib/catalog/context";
import { getPublicSiteContent } from "@/lib/content/functions";
import { SiteContentProvider } from "@/lib/content/context";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { SiteShell } from "@/components/shell";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
  loader: async () => {
    const [catalog, content] = await Promise.all([getPublicCatalog(), getPublicSiteContent()]);
    return { catalog, content };
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Trophies & Custom Awards in Nairobi | TouchAwards" },
      {
        name: "description",
        content:
          "Trophies, plaques and personalised awards for teams, schools and special occasions in Nairobi. Review your engraving proof and confirm timing before ordering.",
      },
      { name: "theme-color", content: "#712125" },
    ],
    links: [
      { rel: "icon", type: "image/png", sizes: "48x48", href: "/icons/favicon-48.png?v=2" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/icons/favicon-32.png?v=2" },
      { rel: "icon", type: "image/png", sizes: "16x16", href: "/icons/favicon-16.png?v=2" },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg?v=2" },
      { rel: "shortcut icon", href: "/favicon.ico?v=2" },
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400..600&family=JetBrains+Mono:wght@400;500&family=Outfit:wght@300;400;500;600&display=swap",
      },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/icons/apple-touch-icon.png" },
    ],
  }),
  component: RootDocument,
});

function RootDocument() {
  const { catalog, content } = Route.useLoaderData();
  const isAdmin = useRouterState({
    select: (state) => state.location.pathname.startsWith("/admin"),
  });

  return (
    <html lang="en" className="antialiased" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var t=localStorage.getItem('touchawards-theme')||localStorage.getItem('touchline-theme');if(t!=='dark'&&t!=='light'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t;localStorage.setItem('touchawards-theme',t)}catch(e){document.documentElement.dataset.theme='light'}})();",
          }}
        />
      </head>
      <body>
        <PreviewHostBridge />
        <CatalogProvider catalog={catalog}>
          <SiteContentProvider content={content}>
            <AuthProvider>
              {isAdmin ? (
                <Outlet />
              ) : (
                <SiteShell>
                  <Outlet />
                </SiteShell>
              )}
            </AuthProvider>
          </SiteContentProvider>
        </CatalogProvider>
        <Scripts />
      </body>
    </html>
  );
}
