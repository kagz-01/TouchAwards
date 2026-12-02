import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  ArrowUpRight,
  ClipboardList,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  ShieldCheck,
  Truck,
  Users,
} from "lucide-react";
import { Toaster } from "sonner";
import { UserButton } from "@/lib/auth/gates";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
  head: () => ({
    meta: [
      { title: "TouchAwards Desk" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function AdminLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isHome = pathname === "/admin" || pathname === "/admin/";
  const pageTitle =
    pathname === "/admin/quotes"
      ? "Quote requests"
      : pathname === "/admin/customers"
      ? "Customers & recipients"
      : pathname === "/admin/delivery"
        ? "Delivery queue"
        : isHome
          ? "Command Hub"
          : "Order operations";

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
            <p className="px-3 text-xs font-medium tracking-widest text-stone uppercase">
              Operations
            </p>
            <Link
              to="/admin"
              aria-current={isHome ? "page" : undefined}
              className={cn(
                "mt-2 flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass",
                isHome
                  ? "bg-ink text-cream"
                  : "text-ink-soft hover:bg-paper-deep hover:text-ink",
              )}
            >
              <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />
              Command Hub
            </Link>
            <Link
              to="/admin/payments"
              aria-current={pathname === "/admin/payments" ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass",
                pathname === "/admin/payments"
                  ? "bg-ink text-cream"
                  : "text-ink-soft hover:bg-paper-deep hover:text-ink",
              )}
            >
              <ClipboardList className="size-4 shrink-0" aria-hidden="true" />
              Orders & payments
            </Link>
            <Link
              to="/admin/customers"
              aria-current={pathname === "/admin/customers" ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass",
                pathname === "/admin/customers"
                  ? "bg-ink text-cream"
                  : "text-ink-soft hover:bg-paper-deep hover:text-ink",
              )}
            >
              <Users className="size-4 shrink-0" aria-hidden="true" />
              Customers
            </Link>
            <Link
              to="/admin/delivery"
              aria-current={pathname === "/admin/delivery" ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass",
                pathname === "/admin/delivery"
                  ? "bg-ink text-cream"
                  : "text-ink-soft hover:bg-paper-deep hover:text-ink",
              )}
            >
              <Truck className="size-4 shrink-0" aria-hidden="true" />
              Delivery queue
            </Link>
            <Link
              to="/admin/quotes"
              aria-current={pathname === "/admin/quotes" ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass",
                pathname === "/admin/quotes"
                  ? "bg-ink text-cream"
                  : "text-ink-soft hover:bg-paper-deep hover:text-ink",
              )}
            >
              <MessageSquareText className="size-4 shrink-0" aria-hidden="true" />
              Quote requests
            </Link>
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
                    className="absolute left-0 top-12 z-30 w-64 border border-line bg-cream p-2 shadow-lg"
                  >
                    <Link
                      to="/admin"
                      aria-current={isHome ? "page" : undefined}
                      onClick={(event) => {
                        event.currentTarget.closest("details")?.removeAttribute("open");
                      }}
                      className={cn(
                        "flex min-h-11 items-center gap-3 rounded px-3 text-sm font-medium",
                        isHome
                          ? "bg-ink text-cream"
                          : "text-ink-soft hover:bg-paper-deep hover:text-ink",
                      )}
                    >
                      <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />
                      Command Hub
                    </Link>
                    <Link
                      to="/admin/payments"
                      aria-current={pathname === "/admin/payments" ? "page" : undefined}
                      onClick={(event) => {
                        event.currentTarget.closest("details")?.removeAttribute("open");
                      }}
                      className={cn(
                        "flex min-h-11 items-center gap-3 rounded px-3 text-sm font-medium",
                        pathname === "/admin/payments"
                          ? "bg-ink text-cream"
                          : "text-ink-soft hover:bg-paper-deep hover:text-ink",
                      )}
                    >
                      <ClipboardList className="size-4 shrink-0" aria-hidden="true" />
                      Orders & payments
                    </Link>
                    <Link
                      to="/admin/customers"
                      aria-current={pathname === "/admin/customers" ? "page" : undefined}
                      onClick={(event) => {
                        event.currentTarget.closest("details")?.removeAttribute("open");
                      }}
                      className={cn(
                        "flex min-h-11 items-center gap-3 rounded px-3 text-sm font-medium",
                        pathname === "/admin/customers"
                          ? "bg-ink text-cream"
                          : "text-ink-soft hover:bg-paper-deep hover:text-ink",
                      )}
                    >
                      <Users className="size-4 shrink-0" aria-hidden="true" />
                      Customers
                    </Link>
                    <Link
                      to="/admin/delivery"
                      aria-current={pathname === "/admin/delivery" ? "page" : undefined}
                      onClick={(event) => {
                        event.currentTarget.closest("details")?.removeAttribute("open");
                      }}
                      className={cn(
                        "flex min-h-11 items-center gap-3 rounded px-3 text-sm font-medium",
                        pathname === "/admin/delivery"
                          ? "bg-ink text-cream"
                          : "text-ink-soft hover:bg-paper-deep hover:text-ink",
                      )}
                    >
                      <Truck className="size-4 shrink-0" aria-hidden="true" />
                      Delivery queue
                    </Link>
                    <Link
                      to="/admin/quotes"
                      aria-current={pathname === "/admin/quotes" ? "page" : undefined}
                      onClick={(event) => {
                        event.currentTarget.closest("details")?.removeAttribute("open");
                      }}
                      className={cn(
                        "flex min-h-11 items-center gap-3 rounded px-3 text-sm font-medium",
                        pathname === "/admin/quotes"
                          ? "bg-ink text-cream"
                          : "text-ink-soft hover:bg-paper-deep hover:text-ink",
                      )}
                    >
                      <MessageSquareText className="size-4 shrink-0" aria-hidden="true" />
                      Quote requests
                    </Link>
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
