import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  ArrowUpRight,
  BarChart3,
  ClipboardList,
  FileText,
  LayoutDashboard,
  ListFilter,
  Menu,
  MessageSquareText,
  PackageOpen,
  PackageSearch,
  Star,
  ShieldCheck,
  Truck,
  Users,
} from "lucide-react";
import { Toaster } from "sonner";
import { UserButton } from "@/lib/auth/gates";
import { cn } from "@/lib/utils";

const NAV_GROUPS = [
  {
    label: "Operations",
    items: [
      { to: "/admin", label: "Command Hub", icon: LayoutDashboard },
      { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
      { to: "/admin/payments", label: "Orders & payments", icon: ClipboardList },
      { to: "/admin/customers", label: "Customers", icon: Users },
      { to: "/admin/delivery", label: "Delivery queue", icon: Truck },
      { to: "/admin/quotes", label: "Quote requests", icon: MessageSquareText },
      { to: "/admin/reviews", label: "Customer reviews", icon: Star },
    ],
  },
  {
    label: "Catalog & storefront",
    items: [
      { to: "/admin/catalog", label: "Award catalog", icon: PackageSearch },
      { to: "/admin/categories", label: "Occasion categories", icon: ListFilter },
      { to: "/admin/programs", label: "Award packs", icon: PackageOpen },
      { to: "/admin/content", label: "Storefront content", icon: FileText },
    ],
  },
] as const;
const NAV_ITEMS = [...NAV_GROUPS[0].items, ...NAV_GROUPS[1].items] as const;

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
  head: () => ({
    meta: [
      { title: "TouchAwards Desk" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function AdminNavigation({
  pathname,
  homeActive,
  mobile = false,
}: {
  pathname: string;
  homeActive: boolean;
  mobile?: boolean;
}) {
  return (
    <>
      {NAV_GROUPS.map((group) => (
        <section key={group.label} className={mobile ? "mt-2" : "mt-5"}>
          <h2 className="px-3 py-1 text-[0.68rem] font-medium tracking-widest text-stone uppercase">
            {group.label}
          </h2>
          <ul className="grid gap-0.5">
            {group.items.map((item) => {
              const active = item.to === "/admin" ? homeActive : pathname === item.to;
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    aria-current={active ? "page" : undefined}
                    onClick={(event) => {
                      if (mobile) {
                        event.currentTarget.closest("details")?.removeAttribute("open");
                      }
                    }}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass",
                      active
                        ? "bg-ink text-cream"
                        : "text-ink-soft hover:bg-paper-deep hover:text-ink",
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}

function AdminLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isHome = pathname === "/admin" || pathname === "/admin/";
  const pageTitle =
    NAV_ITEMS.find((item) =>
      item.to === "/admin" ? isHome : pathname === item.to,
    )?.label ?? "Admin workspace";

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Toaster position="top-center" />
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-64 shrink-0 flex-col border-r border-line bg-paper px-4 py-5 lg:flex">
          <Link
            to="/admin"
            className="flex items-center gap-3 rounded-md p-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-md bg-ink text-sm font-semibold tracking-wide text-cream">
              TA
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-lg">TouchAwards Desk</span>
              <span className="block text-xs text-ink-soft">Order operations</span>
            </span>
          </Link>

          <nav aria-label="Admin navigation" className="mt-9">
            <AdminNavigation pathname={pathname} homeActive={isHome} />
          </nav>

          <div className="mt-auto border-t border-line pt-4">
            <Link
              to="/"
              className="flex min-h-11 items-center justify-between gap-2 rounded-md px-3 text-sm text-ink-soft transition-colors hover:bg-paper-deep hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
            >
              Open storefront
              <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
            <div className="mt-3 px-3">
              <UserButton />
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur-sm sm:px-6 lg:px-8">
            <div className="flex min-h-11 items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-md bg-ink text-xs font-semibold tracking-wide text-cream lg:hidden">
                  TA
                </span>
                <div className="min-w-0">
                  <p className="truncate font-display text-lg lg:hidden">TouchAwards Desk</p>
                  <p className="hidden text-sm font-medium lg:block">{pageTitle}</p>
                </div>
                <details className="relative lg:hidden">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md border border-line px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass [&::-webkit-details-marker]:hidden">
                    <Menu className="size-4" aria-hidden="true" />
                    Menu
                  </summary>
                  <nav
                    aria-label="Mobile admin navigation"
                    className="absolute left-0 top-12 z-30 max-h-[calc(100dvh-5rem)] w-72 overflow-y-auto border border-line bg-cream p-2 shadow-lg"
                  >
                    <AdminNavigation pathname={pathname} homeActive={isHome} mobile />
                    <Link
                      to="/"
                      onClick={(event) => {
                        event.currentTarget.closest("details")?.removeAttribute("open");
                      }}
                      className="flex min-h-11 items-center justify-between gap-2 rounded px-3 text-sm text-ink-soft hover:bg-paper-deep hover:text-ink"
                    >
                      Open storefront
                      <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                    </Link>
                    <div className="border-t border-line px-3 py-3">
                      <UserButton />
                    </div>
                  </nav>
                </details>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                <span className="hidden items-center gap-1.5 text-xs text-ink-soft sm:inline-flex">
                  <ShieldCheck className="size-4" aria-hidden="true" />
                  Admin workspace
                </span>
                <Link
                  to="/"
                  className="hidden min-h-11 items-center gap-2 rounded-md border border-line px-3 text-sm font-medium transition-colors hover:border-brass sm:inline-flex lg:hidden"
                >
                  Storefront
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </header>

          <main className="min-w-0 flex-1">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
