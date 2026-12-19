import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ArrowUpRight,
  BarChart3,
  Bell,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Download,
  FileText,
  LayoutDashboard,
  ListFilter,
  LogOut,
  MessageSquareText,
  Moon,
  PackageOpen,
  PackageSearch,
  PanelLeft,
  PanelLeftClose,
  Search,
  Smartphone,
  Star,
  Sun,
  Truck,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast, Toaster } from "sonner";
import { getAdminDeskSession, lockAdminDesk } from "@/lib/auth/admin-desk-functions";
import { authClient } from "@/lib/auth/client";
import { useScrolled } from "@/lib/motion";
import { getAdminOrderOverview, quickSearchAdminDesk } from "@/lib/payments/admin-functions";
import { cn, kes } from "@/lib/utils";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Overview = Awaited<ReturnType<typeof getAdminOrderOverview>>;
type OverviewBadgeKey = "orders_attention" | "quote_follow_up" | "out_for_delivery";

type NavItem = {
  to:
    | "/admin"
    | "/admin/analytics"
    | "/admin/payments"
    | "/admin/customers"
    | "/admin/delivery"
    | "/admin/quotes"
    | "/admin/reviews"
    | "/admin/catalog"
    | "/admin/categories"
    | "/admin/programs"
    | "/admin/content";
  label: string;
  icon: typeof LayoutDashboard;
  badgeKey?: OverviewBadgeKey;
};

type NavGroup = {
  id: string;
  label: string;
  icon: typeof ClipboardList;
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    id: "operations",
    label: "Operations & Fulfilment",
    icon: ClipboardList,
    items: [
      {
        to: "/admin/payments",
        label: "Orders & payments",
        icon: ClipboardList,
        badgeKey: "orders_attention",
      },
      {
        to: "/admin/quotes",
        label: "Quote requests",
        icon: MessageSquareText,
        badgeKey: "quote_follow_up",
      },
      {
        to: "/admin/delivery",
        label: "Delivery queue",
        icon: Truck,
        badgeKey: "out_for_delivery",
      },
      { to: "/admin/customers", label: "Customers", icon: Users },
      { to: "/admin/reviews", label: "Customer reviews", icon: Star },
      { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    id: "catalog",
    label: "Catalog & Storefront",
    icon: PackageSearch,
    items: [
      { to: "/admin/catalog", label: "Award catalog", icon: PackageSearch },
      { to: "/admin/categories", label: "Occasion categories", icon: ListFilter },
      { to: "/admin/programs", label: "Award packs", icon: PackageOpen },
      { to: "/admin/content", label: "Storefront content", icon: FileText },
    ],
  },
];

const ALL_NAV_ITEMS: NavItem[] = [
  { to: "/admin", label: "Command Hub", icon: LayoutDashboard },
  ...NAV_GROUPS.flatMap((group) => group.items),
];

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
  head: () => ({
    meta: [{ title: "TouchAwards Desk" }, { name: "robots", content: "noindex,nofollow" }],
  }),
});

function playDeskAlarmChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    for (const [offset, freq] of [
      [0, 880],
      [0.14, 1174.66],
    ] as const) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + offset);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.14, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.36);
    }
  } catch {
    // Ignore autoplay restriction before user interaction
  }
}

function badgeValue(overview: Overview | null, key?: OverviewBadgeKey): number {
  if (!overview || !key) return 0;
  if (key === "orders_attention") {
    return overview.payment_follow_up + overview.proof_decisions + overview.production_and_qc;
  }
  if (key === "quote_follow_up") return overview.quote_follow_up;
  if (key === "out_for_delivery") return overview.out_for_delivery;
  return 0;
}

function AdminLayout() {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isLoginPage = pathname === "/admin/login" || pathname === "/admin/login/";
  const isHome = pathname === "/admin" || pathname === "/admin/";
  const pageTitle =
    ALL_NAV_ITEMS.find((item) => (item.to === "/admin" ? isHome : pathname === item.to))?.label ??
    "Command Hub";

  const [sessionState, setSessionState] = useState<"checking" | "authorized" | "locked">(
    isLoginPage ? "authorized" : "checking",
  );
  const [authMethod, setAuthMethod] = useState<"password" | "oauth" | null>(null);
  const [actorLabel, setActorLabel] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showInstallHelp, setShowInstallHelp] = useState(false);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("ta-admin-sidebar-collapsed") === "1";
  });
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = { operations: false, catalog: false };
    for (const group of NAV_GROUPS) {
      if (group.items.some((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))) {
        initial[group.id] = true;
      }
    }
    if (!initial.operations && !initial.catalog) initial.operations = true;
    return initial;
  });
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [liveResults, setLiveResults] = useState<Awaited<
    ReturnType<typeof quickSearchAdminDesk>
  > | null>(null);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [overview, setOverview] = useState<Overview | null>(null);
  const prevOverviewRef = useRef<Overview | null>(null);
  const scrolled = useScrolled(8);
  const drawerRef = useRef<HTMLDivElement>(null);

  const isActive = useCallback(
    (to: string) => (to === "/admin" ? isHome : pathname === to || pathname.startsWith(`${to}/`)),
    [isHome, pathname],
  );

  useEffect(() => {
    const saved =
      window.localStorage.getItem("touchawards-theme") ??
      window.localStorage.getItem("touchline-theme");
    const next =
      saved === "dark" || saved === "light"
        ? saved
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("touchawards-theme", next);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setAlertsOpen(false);
    for (const group of NAV_GROUPS) {
      if (group.items.some((item) => isActive(item.to))) {
        setOpenGroups((prev) => (prev[group.id] ? prev : { ...prev, [group.id]: true }));
      }
    }
  }, [pathname, isActive]);

  useEffect(() => {
    // Isolate TouchAwards Desk as a standalone PWA (/admin scope, dedicated manifest, icons & SW).
    const manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (manifestLink) manifestLink.setAttribute("href", "/manifest-admin.webmanifest");
    const appleIcon = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
    if (appleIcon) appleIcon.setAttribute("href", "/icons/desk-apple-touch-icon.png?v=3");
    const appleTitle = document.querySelector<HTMLMetaElement>(
      'meta[name="apple-mobile-web-app-title"]',
    );
    if (appleTitle) appleTitle.setAttribute("content", "TouchAwards Desk");
    document
      .querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="shortcut icon"]')
      .forEach((el) => {
        el.setAttribute("href", "/icons/desk-favicon-32.png?v=3");
        el.setAttribute("type", "image/png");
      });

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw-admin.js", { scope: "/admin" }).catch(() => undefined);
    }

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstallPrompt(null);
      setIsStandalone(true);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, [pathname]);

  useEffect(() => {
    if (!commandOpen || sessionState !== "authorized") return;
    const trimmed = commandQuery.trim();
    if (trimmed.length < 2) {
      setLiveResults(null);
      return;
    }
    const timer = window.setTimeout(() => {
      void quickSearchAdminDesk({ data: { query: trimmed } })
        .then(setLiveResults)
        .catch(() => setLiveResults(null));
    }, 200);
    return () => window.clearTimeout(timer);
  }, [commandOpen, commandQuery, sessionState]);

  useEffect(() => {
    if (isLoginPage) {
      setSessionState("authorized");
      return;
    }
    let active = true;
    void getAdminDeskSession()
      .then((session) => {
        if (!active) return;
        if (!session.authorized) {
          setSessionState("locked");
          void navigate({
            to: "/admin/login",
            search: pathname !== "/admin" ? { from: pathname } : {},
            replace: true,
          });
          return;
        }
        setAuthMethod(session.method);
        setActorLabel(session.actorLabel);
        setSessionState("authorized");
      })
      .catch(() => {
        if (!active) return;
        setSessionState("locked");
        void navigate({ to: "/admin/login", replace: true });
      });
    return () => {
      active = false;
    };
  }, [isLoginPage, navigate, pathname]);

  useEffect(() => {
    if (isLoginPage || sessionState !== "authorized") return;
    let active = true;

    const pullOverview = () => {
      void getAdminOrderOverview()
        .then((data) => {
          if (!active) return;
          const prev = prevOverviewRef.current;
          if (prev) {
            const newPaid =
              data.proof_decisions +
              data.production_and_qc -
              (prev.proof_decisions + prev.production_and_qc);
            const newQuotes = data.quote_follow_up - prev.quote_follow_up;

            if (newPaid > 0 || newQuotes > 0) {
              playDeskAlarmChime();
              const msg =
                newPaid > 0 && newQuotes > 0
                  ? `${newPaid} new paid order(s) & ${newQuotes} new bulk quote(s) arrived!`
                  : newPaid > 0
                    ? `${newPaid} new paid order(s) ready for proof review!`
                    : `${newQuotes} new bulk quote request(s) arrived!`;
              toast.success(msg, {
                duration: 8000,
                action: {
                  label: newPaid > 0 ? "View orders" : "View quotes",
                  onClick: () =>
                    void navigate({ to: newPaid > 0 ? "/admin/payments" : "/admin/quotes" }),
                },
              });
              if (typeof Notification !== "undefined" && Notification.permission === "granted") {
                new Notification("TouchAwards Desk Alert", { body: msg });
              }
            }
          }
          prevOverviewRef.current = data;
          setOverview(data);
        })
        .catch(() => undefined);
    };

    pullOverview();
    const timer = window.setInterval(pullOverview, 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [isLoginPage, navigate, pathname, sessionState]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      const inInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if (event.key === "/" && !inInput) {
        event.preventDefault();
        setCommandOpen(true);
      } else if (event.key === "Escape") {
        setCommandOpen(false);
        setMobileOpen(false);
        setAlertsOpen(false);
        setShowInstallHelp(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const first = drawerRef.current?.querySelector<HTMLElement>("a, button");
    first?.focus();
  }, [mobileOpen]);

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("touchawards-theme", next);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", next === "dark" ? "#1b0d0f" : "#fbf7ef");
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await lockAdminDesk();
      if (authMethod === "oauth") {
        await authClient.signOut().catch(() => undefined);
      }
      toast.success("TouchAwards Desk locked.");
      window.location.assign("/admin/login");
    } catch {
      toast.error("Could not sign out cleanly. Refreshing to lock Desk.");
      window.location.assign("/admin/login");
    } finally {
      setSigningOut(false);
    }
  }

  async function handleInstallDeskApp() {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice.catch(() => ({
        outcome: "dismissed" as const,
      }));
      if (choice.outcome === "accepted") {
        setInstallPrompt(null);
        toast.success("Installing TouchAwards Desk…");
      }
      return;
    }
    setShowInstallHelp(true);
  }

  function handleExpandSidebar() {
    if (window.innerWidth >= 1024) {
      const next = !sidebarCollapsed;
      setSidebarCollapsed(next);
      window.localStorage.setItem("ta-admin-sidebar-collapsed", next ? "1" : "0");
    } else {
      setMobileOpen(true);
    }
  }

  const totalAlerts = overview
    ? overview.payment_follow_up +
      overview.proof_decisions +
      overview.production_and_qc +
      overview.out_for_delivery +
      overview.quote_follow_up +
      overview.pending_reviews
    : 0;

  const filteredCommands = useMemo(
    () =>
      ALL_NAV_ITEMS.filter((item) =>
        item.label.toLowerCase().includes(commandQuery.trim().toLowerCase()),
      ),
    [commandQuery],
  );

  function renderSidebar(collapsed: boolean, onCloseMobile?: () => void) {
    return (
      <div className="flex h-full flex-col">
        <div
          className={cn(
            "flex shrink-0 items-center border-b border-white/10",
            collapsed ? "flex-col justify-center gap-2 px-2 py-3.5" : "justify-between px-4 py-4",
          )}
        >
          <Link
            to="/admin"
            onClick={onCloseMobile}
            className="flex min-w-0 items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-[#e5bf68]"
          >
            <img
              src="/icons/desk-icon-192.png?v=3"
              alt="TouchAwards Desk"
              className="size-9 shrink-0 rounded-xl object-cover shadow-xs"
            />
            {!collapsed ? (
              <span className="min-w-0">
                <span className="block truncate font-display text-base leading-tight text-white">
                  TouchAwards Desk
                </span>
                <span className="block truncate text-[10px] font-semibold tracking-[0.16em] text-[#e5bf68]/90 uppercase">
                  Admin Console
                </span>
              </span>
            ) : null}
          </Link>

          {onCloseMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 text-white hover:bg-white/15"
            >
              <X className="size-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                const next = !sidebarCollapsed;
                setSidebarCollapsed(next);
                window.localStorage.setItem("ta-admin-sidebar-collapsed", next ? "1" : "0");
              }}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="grid size-8 shrink-0 place-items-center rounded-lg border border-white/15 bg-white/5 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              {collapsed ? <PanelLeft className="size-4" /> : <PanelLeftClose className="size-4" />}
            </button>
          )}
        </div>

        <nav aria-label="Admin navigation" className="flex-1 space-y-2 overflow-y-auto px-2.5 py-3">
          <Link
            to="/admin"
            onClick={onCloseMobile}
            title="Command Hub"
            aria-current={isHome ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-all",
              collapsed && "justify-center px-0",
              isHome
                ? "bg-[#fbf7ef] text-[#1b0d0f] shadow-xs"
                : "text-white/85 hover:bg-white/10 hover:text-white",
            )}
          >
            <LayoutDashboard
              className={cn("size-4 shrink-0", isHome ? "text-[#712125]" : "text-[#e5bf68]")}
              aria-hidden="true"
            />
            {!collapsed ? <span className="truncate">Command Hub</span> : null}
          </Link>

          <div className="mx-1 h-px bg-white/10" />

          {NAV_GROUPS.map((group) => {
            const isOpen = Boolean(openGroups[group.id]);
            const groupActive = group.items.some((item) => isActive(item.to));
            const groupBadge = group.items.reduce(
              (sum, item) => sum + badgeValue(overview, item.badgeKey),
              0,
            );
            const GroupIcon = group.icon;

            if (collapsed) {
              return (
                <div key={group.id} className="space-y-1 pt-1">
                  {group.items.map((item) => {
                    const active = isActive(item.to);
                    const ItemIcon = item.icon;
                    const count = badgeValue(overview, item.badgeKey);
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        title={item.label}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "relative flex h-10 items-center justify-center rounded-xl transition-colors",
                          active
                            ? "bg-[#712125] text-white"
                            : "text-white/70 hover:bg-white/10 hover:text-white",
                        )}
                      >
                        <ItemIcon className="size-4" aria-hidden="true" />
                        {count > 0 ? (
                          <span className="absolute top-1.5 right-2 size-2 rounded-full bg-[#e5bf68]" />
                        ) : null}
                      </Link>
                    );
                  })}
                </div>
              );
            }

            return (
              <div key={group.id} className="space-y-1">
                <button
                  type="button"
                  onClick={() =>
                    setOpenGroups((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
                  }
                  aria-expanded={isOpen}
                  className={cn(
                    "flex min-h-10 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-xs font-semibold transition-colors",
                    groupActive && !isOpen
                      ? "bg-white/10 text-white"
                      : isOpen
                        ? "text-white"
                        : "text-white/75 hover:bg-white/8 hover:text-white",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <GroupIcon
                      className={cn(
                        "size-4 shrink-0",
                        groupActive || isOpen ? "text-[#e5bf68]" : "text-white/55",
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">{group.label}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {groupBadge > 0 && !isOpen ? (
                      <span className="rounded-full bg-[#712125] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white tabular-nums">
                        {groupBadge > 99 ? "99+" : groupBadge}
                      </span>
                    ) : null}
                    {isOpen ? (
                      <ChevronDown className="size-3.5 text-white/60" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="size-3.5 text-white/50" aria-hidden="true" />
                    )}
                  </span>
                </button>

                {isOpen ? (
                  <div className="ml-4 space-y-0.5 border-l border-white/12 pl-2.5 pb-1">
                    {group.items.map((item) => {
                      const active = isActive(item.to);
                      const ItemIcon = item.icon;
                      const count = badgeValue(overview, item.badgeKey);
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={onCloseMobile}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "flex min-h-10 items-center justify-between gap-2 rounded-lg px-2.5 text-[13px] font-medium transition-colors",
                            active
                              ? "bg-[#712125] font-semibold text-white shadow-2xs"
                              : "text-white/72 hover:bg-white/8 hover:text-white",
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <ItemIcon
                              className={cn(
                                "size-3.5 shrink-0",
                                active ? "text-[#e5bf68]" : "text-white/50",
                              )}
                              aria-hidden="true"
                            />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {count > 0 ? (
                            <span
                              className={cn(
                                "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums",
                                active ? "bg-white/20 text-white" : "bg-white/12 text-[#e5bf68]",
                              )}
                            >
                              {count > 99 ? "99+" : count}
                            </span>
                          ) : null}
                        </Link>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>

        <div className="shrink-0 space-y-1 border-t border-white/10 p-2.5">
          {!isStandalone ? (
            <button
              type="button"
              onClick={() => void handleInstallDeskApp()}
              title="Install TouchAwards Desk app"
              className={cn(
                "flex min-h-10 w-full items-center rounded-xl border border-[#e5bf68]/35 bg-[#e5bf68]/12 text-xs font-semibold text-[#e5bf68] transition-colors hover:bg-[#e5bf68]/20",
                collapsed ? "justify-center px-0" : "justify-between px-3",
              )}
            >
              {!collapsed ? <span>Install Admin App</span> : null}
              <Download className="size-4 shrink-0" aria-hidden="true" />
            </button>
          ) : null}
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            title="Open live storefront in a new tab"
            className={cn(
              "flex min-h-10 items-center rounded-xl text-xs font-medium text-white/72 no-underline transition-colors hover:bg-white/8 hover:text-white",
              collapsed ? "justify-center px-0" : "justify-between px-3",
            )}
          >
            {!collapsed ? <span>Open Live Storefront</span> : null}
            <ArrowUpRight className="size-4 shrink-0 text-[#e5bf68]" aria-hidden="true" />
          </a>
          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
            title="Lock TouchAwards Desk"
            className={cn(
              "flex min-h-10 w-full items-center rounded-xl text-xs font-medium text-white/70 transition-colors hover:bg-white/8 hover:text-white disabled:opacity-50",
              collapsed ? "justify-center px-0" : "justify-between px-3",
            )}
          >
            {!collapsed ? <span>{signingOut ? "Locking…" : "Sign Out"}</span> : null}
            <LogOut className="size-4 shrink-0 text-white/55" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  if (isLoginPage) {
    return <Outlet />;
  }

  if (sessionState !== "authorized") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#1b0d0f] px-4 text-[#fff5e4]">
        <div
          aria-label="Verifying TouchAwards Desk session"
          className="size-8 animate-spin rounded-full border-2 border-[#e5bf68] border-t-transparent"
        />
        <p className="font-mono text-xs tracking-wider text-[#dacbbd] uppercase">
          Opening TouchAwards Desk…
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-paper text-ink">
      <Toaster position="top-center" />

      {/* Desktop Collapsible Obsidian Sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-white/10 bg-[#1b0d0f] text-white transition-all duration-200 lg:flex",
          sidebarCollapsed ? "w-[72px]" : "w-64",
        )}
      >
        {renderSidebar(sidebarCollapsed)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/45 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation"
            className="relative z-10 h-full w-72 max-w-[85vw] border-r border-white/10 bg-[#1b0d0f] text-white shadow-2xl"
          >
            {renderSidebar(false, () => setMobileOpen(false))}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Executive Sticky Top Bar */}
        <header
          className={cn(
            "sticky top-0 z-30 border-b border-line bg-paper/95 px-3.5 py-2.5 backdrop-blur-md transition-[box-shadow,border-color,background-color] duration-200 sm:px-6 lg:px-8",
            scrolled && "header-crystal-scrolled",
          )}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={handleExpandSidebar}
                aria-label="Toggle navigation menu"
                title="Toggle navigation menu"
                className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-cream text-ink transition-colors hover:border-brass"
              >
                <PanelLeft className="size-4" />
              </button>
              <Link to="/admin" className="flex min-w-0 items-center gap-2">
                <span className="truncate font-display text-sm font-semibold sm:text-base">
                  TouchAwards Desk
                </span>
                <span className="hidden truncate text-xs text-stone md:inline">/ {pageTitle}</span>
              </Link>
            </div>

            <div className="relative flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                aria-label="Quick jump (or press /)"
                title="Quick jump (/ or ⌘K)"
                className="grid size-10 place-items-center rounded-xl border border-line bg-cream text-ink transition-colors hover:border-brass lg:hidden"
              >
                <Search className="size-4" />
              </button>

              <button
                type="button"
                onClick={() => setAlertsOpen((prev) => !prev)}
                aria-label={
                  totalAlerts > 0
                    ? `${totalAlerts} operational items need attention`
                    : "No operational alerts"
                }
                title="Operational alerts"
                className="relative grid size-10 place-items-center rounded-xl border border-line bg-cream text-ink transition-colors hover:border-brass"
              >
                <Bell className="size-4" />
                {totalAlerts > 0 ? (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[9px] font-bold leading-none text-cream tabular-nums">
                    {totalAlerts > 99 ? "99+" : totalAlerts}
                  </span>
                ) : null}
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
                title={theme === "light" ? "Dark theme" : "Light theme"}
                className="grid size-10 place-items-center rounded-xl border border-line bg-cream text-ink transition-colors hover:border-brass"
              >
                {theme === "light" ? (
                  <Moon className="size-4" />
                ) : (
                  <Sun className="size-4 text-brass" />
                )}
              </button>

              {installPrompt ? (
                <button
                  type="button"
                  onClick={() => void handleInstallDeskApp()}
                  aria-label="Install TouchAwards Desk app"
                  title="Install TouchAwards Desk app"
                  className="hidden h-10 items-center gap-1.5 rounded-xl border border-brass/40 bg-cream px-2.5 text-xs font-semibold text-ink transition-colors hover:border-brass sm:inline-flex"
                >
                  <Download className="size-3.5 text-brass-deep" aria-hidden="true" />
                  <span className="hidden md:inline">Install Desk</span>
                </button>
              ) : null}

              <button
                type="button"
                disabled={signingOut}
                onClick={() => void handleSignOut()}
                aria-label="Lock Desk & sign out"
                title={
                  actorLabel ? `Signed in (${actorLabel}) · Lock Desk` : "Lock Desk & sign out"
                }
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-cream px-2.5 text-xs font-medium text-ink transition-colors hover:border-brass disabled:opacity-50"
              >
                <LogOut className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">{signingOut ? "Locking…" : "Sign out"}</span>
              </button>

              {alertsOpen ? (
                <div
                  className="crystal-glass absolute top-12 right-0 z-50 w-68 rounded-2xl border p-3 shadow-2xl"
                  onClick={() => setAlertsOpen(false)}
                >
                  <p className="px-1.5 text-[11px] font-bold tracking-wider text-stone uppercase">
                    Needs Action
                  </p>
                  <div className="mt-2 space-y-1">
                    <Link
                      to="/admin/payments"
                      search={{ filter: "payment_attention" }}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium hover:bg-paper-deep"
                    >
                      <span>Payment follow-up</span>
                      <span className="rounded-full bg-paper-deep px-2 py-0.5 font-bold tabular-nums">
                        {overview?.payment_follow_up ?? 0}
                      </span>
                    </Link>
                    <Link
                      to="/admin/payments"
                      search={{ filter: "proof" }}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium hover:bg-paper-deep"
                    >
                      <span>Proof decisions</span>
                      <span className="rounded-full bg-paper-deep px-2 py-0.5 font-bold tabular-nums">
                        {overview?.proof_decisions ?? 0}
                      </span>
                    </Link>
                    <Link
                      to="/admin/payments"
                      search={{ filter: "production" }}
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium hover:bg-paper-deep"
                    >
                      <span>Production &amp; QC</span>
                      <span className="rounded-full bg-paper-deep px-2 py-0.5 font-bold tabular-nums">
                        {overview?.production_and_qc ?? 0}
                      </span>
                    </Link>
                    <Link
                      to="/admin/delivery"
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium hover:bg-paper-deep"
                    >
                      <span>Out for delivery</span>
                      <span className="rounded-full bg-paper-deep px-2 py-0.5 font-bold tabular-nums">
                        {overview?.out_for_delivery ?? 0}
                      </span>
                    </Link>
                    <Link
                      to="/admin/quotes"
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium hover:bg-paper-deep"
                    >
                      <span>Quote follow-up</span>
                      <span className="rounded-full bg-paper-deep px-2 py-0.5 font-bold tabular-nums">
                        {overview?.quote_follow_up ?? 0}
                      </span>
                    </Link>
                    <Link
                      to="/admin/reviews"
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium hover:bg-paper-deep"
                    >
                      <span>Pending reviews</span>
                      <span className="rounded-full bg-paper-deep px-2 py-0.5 font-bold tabular-nums">
                        {overview?.pending_reviews ?? 0}
                      </span>
                    </Link>
                    <Link
                      to="/admin/catalog"
                      className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium hover:bg-paper-deep"
                    >
                      <span>Hidden draft awards</span>
                      <span className="rounded-full bg-paper-deep px-2 py-0.5 font-bold tabular-nums">
                        {overview?.hidden_products ?? 0}
                      </span>
                    </Link>
                  </div>
                  {overview?.recent_activity?.length ? (
                    <div className="mt-3 border-t border-line/70 pt-2">
                      <p className="px-1.5 text-[10px] font-bold tracking-wider text-stone uppercase">
                        Recent Activity
                      </p>
                      <ul className="mt-1 space-y-1">
                        {overview.recent_activity.slice(0, 5).map((item) => (
                          <li
                            key={item.id}
                            className="truncate px-1.5 py-0.5 text-[11px] text-ink-soft"
                          >
                            {item.label}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-3.5 py-5 pb-24 sm:px-6 lg:px-8 lg:pb-10">
          <div className="mx-auto max-w-7xl">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="mb-5 flex min-h-10 w-full items-center justify-between gap-2 rounded-xl border border-line bg-cream px-3.5 py-2 text-left text-xs text-stone transition-colors hover:border-brass"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Search className="size-3.5 shrink-0" />
                <span className="truncate">
                  Jump to Orders, Quotes, Delivery, Customers, Catalog… (/)
                </span>
              </span>
              <kbd className="hidden shrink-0 rounded bg-paper-deep px-1.5 py-0.5 font-mono text-[10px] text-ink-soft sm:inline-block">
                ⌘K
              </kbd>
            </button>
            <Outlet />
          </div>
        </main>
      </div>

      {/* 5-Tab Sticky Mobile Bottom Bar */}
      <nav
        aria-label="Mobile admin navigation"
        className="sticky-bar-glass fixed inset-x-0 bottom-0 z-40 border-t border-line pb-[env(safe-area-inset-bottom,0px)] lg:hidden"
      >
        <div className="grid grid-cols-5 gap-1 px-1.5 py-1">
          {[
            { to: "/admin" as const, label: "Hub", icon: LayoutDashboard, badge: 0 },
            {
              to: "/admin/payments" as const,
              label: "Orders",
              icon: ClipboardList,
              badge: badgeValue(overview, "orders_attention"),
            },
            {
              to: "/admin/quotes" as const,
              label: "Quotes",
              icon: MessageSquareText,
              badge: badgeValue(overview, "quote_follow_up"),
            },
            {
              to: "/admin/delivery" as const,
              label: "Delivery",
              icon: Truck,
              badge: badgeValue(overview, "out_for_delivery"),
            },
            { to: "/admin/catalog" as const, label: "Catalog", icon: PackageSearch, badge: 0 },
          ].map((tab) => {
            const active = isActive(tab.to);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 transition-colors",
                  active ? "bg-ink text-cream" : "text-ink-soft hover:text-ink",
                )}
              >
                <Icon className={cn("size-4", active && "text-brass")} aria-hidden="true" />
                <span className="text-[10px] font-semibold leading-none">{tab.label}</span>
                {tab.badge > 0 ? (
                  <span
                    className={cn(
                      "absolute top-1 right-2.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-1 text-[9px] font-bold leading-none tabular-nums",
                      active ? "bg-brass text-[#26090c]" : "bg-ink text-cream",
                    )}
                  >
                    {tab.badge > 99 ? "99+" : tab.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Quick Jump Command Palette */}
      {commandOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-ink/45 px-4 pt-16 backdrop-blur-xs"
          onClick={() => setCommandOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Quick jump"
            className="crystal-glass w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <Search className="size-4 text-brass-deep" />
              <input
                autoFocus
                type="text"
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                placeholder="Jump to Orders, Quotes, Delivery, Customers, Catalog…"
                className="flex-1 bg-transparent text-sm text-ink outline-none"
              />
              <button
                type="button"
                onClick={() => setCommandOpen(false)}
                className="rounded-md bg-paper-deep px-2 py-1 text-[11px] font-mono text-stone"
              >
                ESC
              </button>
            </div>
            <div className="max-h-96 space-y-1 overflow-y-auto p-2">
              {liveResults &&
              (liveResults.orders.length > 0 ||
                liveResults.quotes.length > 0 ||
                liveResults.products.length > 0) ? (
                <div className="mb-2 space-y-1 border-b border-line pb-2">
                  <p className="px-2 text-[10px] font-bold tracking-wider text-stone uppercase">
                    Live Desk Matches
                  </p>
                  {liveResults.orders.map((order) => (
                    <button
                      key={order.id}
                      type="button"
                      onClick={() => {
                        setCommandOpen(false);
                        setCommandQuery("");
                        void navigate({ to: "/admin/payments", search: { q: order.id } });
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-ink hover:bg-paper-deep"
                    >
                      <span className="truncate font-medium">
                        Order: {order.name} ({order.status})
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums">
                        {kes(order.total_kes)}
                      </span>
                    </button>
                  ))}
                  {liveResults.quotes.map((quote) => (
                    <button
                      key={quote.id}
                      type="button"
                      onClick={() => {
                        setCommandOpen(false);
                        setCommandQuery("");
                        void navigate({ to: "/admin/quotes" });
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-ink hover:bg-paper-deep"
                    >
                      <span className="truncate font-medium">
                        Quote: {quote.name}
                        {quote.organisation ? ` · ${quote.organisation}` : ""}
                      </span>
                      <span className="shrink-0 text-stone">{quote.status}</span>
                    </button>
                  ))}
                  {liveResults.products.map((product) => (
                    <button
                      key={product.slug}
                      type="button"
                      onClick={() => {
                        setCommandOpen(false);
                        setCommandQuery("");
                        void navigate({ to: "/admin/catalog" });
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-ink hover:bg-paper-deep"
                    >
                      <span className="truncate font-medium">Award: {product.name}</span>
                      <span className="shrink-0 font-mono text-[11px] text-stone">
                        {product.sku}
                      </span>
                    </button>
                  ))}
                </div>
              ) : null}
              {filteredCommands.map((item) => {
                const Icon = item.icon;
                const count = badgeValue(overview, item.badgeKey);
                return (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => {
                      setCommandOpen(false);
                      setCommandQuery("");
                      void navigate({ to: item.to });
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium text-ink transition-colors hover:bg-paper-deep"
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="size-4 text-brass-deep" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      {count > 0 ? (
                        <span className="rounded-full bg-paper-deep px-2 py-0.5 text-xs font-semibold tabular-nums">
                          {count}
                        </span>
                      ) : null}
                      <ChevronRight className="size-4 text-stone" />
                    </span>
                  </button>
                );
              })}
              {filteredCommands.length === 0 ? (
                <p className="py-6 text-center text-sm text-stone">No matching workspace</p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* TouchAwards Desk PWA Install Help Modal */}
      {showInstallHelp ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setShowInstallHelp(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install TouchAwards Desk"
            className="surface-card w-full max-w-sm space-y-4 rounded-2xl border border-line p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <img
                  src="/icons/desk-icon-192.png?v=3"
                  alt="TouchAwards Desk"
                  className="size-10 rounded-xl"
                />
                <div>
                  <h3 className="font-display text-lg font-semibold text-ink">
                    Install TouchAwards Desk
                  </h3>
                  <p className="text-[11px] text-stone">Dedicated Admin Console App (/admin)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallHelp(false)}
                aria-label="Close install help"
                className="rounded-lg p-1.5 text-stone hover:text-ink"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs leading-relaxed text-ink-soft">
              <p>
                <strong className="text-ink">Desktop / Android Chrome:</strong> Open{" "}
                <code className="font-mono text-[11px] text-ink">/admin</code> directly (not via the
                storefront tab), then tap{" "}
                <strong className="text-ink">⋮ → Install page as app</strong> or{" "}
                <strong className="text-ink">Add to Home screen</strong>.
              </p>
              <p>
                <strong className="text-ink">iPhone / iPad Safari:</strong> Open{" "}
                <code className="font-mono text-[11px] text-ink">/admin</code> → tap{" "}
                <strong className="text-ink">Share</strong> →{" "}
                <strong className="text-ink">Add to Home Screen</strong>.
              </p>
            </div>
            <div className="flex gap-2">
              <a
                href="/admin"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-line bg-paper px-3 text-xs font-semibold text-ink no-underline hover:border-brass"
              >
                <Smartphone className="size-3.5" />
                Open /admin Clean
              </a>
              <button
                type="button"
                onClick={() => setShowInstallHelp(false)}
                className="min-h-10 flex-1 rounded-xl bg-[#712125] px-3 text-xs font-bold text-[#fff8eb]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
