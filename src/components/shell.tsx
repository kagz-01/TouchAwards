import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Award,
  BookOpen,
  Briefcase,
  ChevronRight,
  FileText,
  GraduationCap,
  HeartHandshake,
  Home,
  Layers,
  LayoutGrid,
  MapPin,
  Menu,
  MessageCircle,
  Moon,
  PackageCheck,
  Phone,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  Trophy,
  Truck,
  Users,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Toaster } from "sonner";
import { BRAND, waLink, WHATSAPP_ENQUIRY_TEMPLATE } from "@/lib/brand";
import { useCatalog } from "@/lib/catalog/context";
import { useSiteContent } from "@/lib/content/context";
import { useScrolled } from "@/lib/motion";
import { useShop } from "@/lib/store";
import { cn } from "@/lib/utils";

function useHydratedShop() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const unsub = useShop.persist.onFinishHydration(() => setReady(true));
    if (useShop.persist.hasHydrated()) setReady(true);
    else void useShop.persist.rehydrate();
    return unsub;
  }, []);
  return ready;
}

export function SiteShell({ children }: { children: ReactNode }) {
  const { occasions } = useCatalog();
  const { announcement } = useSiteContent();
  const ready = useHydratedShop();
  const count = useShop((s) => s.cart.reduce((sum, line) => sum + line.qty, 0));
  const compare = useShop((s) => s.compare);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const isBulkPick = useRouterState({
    select: (s) =>
      s.location.pathname === "/shop" && String(s.location.href ?? "").includes("bulkPick=1"),
  });
  const scrolled = useScrolled(12);
  const [open, setOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileMenuTop, setMobileMenuTop] = useState(0);
  const headerRef = useRef<HTMLElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const mobileInlineSearchRef = useRef<HTMLInputElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const hasFocusedMobileBottomBar =
    path === "/cart" ||
    path === "/checkout" ||
    (path.startsWith("/shop/") && path !== "/shop/") ||
    isBulkPick;
  const showBottomNav = !open && !hasFocusedMobileBottomBar;
  const hasStickyMobileBar = hasFocusedMobileBottomBar || showBottomNav;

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
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", next === "dark" ? "#712125" : "#fbf7ef");
    document
      .querySelector<HTMLLinkElement>('link[rel="manifest"]')
      ?.setAttribute("href", "/__grok/manifest.webmanifest");
    document
      .querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')
      ?.setAttribute("href", "/icons/apple-touch-icon.png");
    document
      .querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-title"]')
      ?.setAttribute("content", "TouchAwards");
  }, []);

  useEffect(() => {
    setOpen(false);
    setMobileSearchOpen(false);
  }, [path]);

  useEffect(() => {
    const onGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      if (window.matchMedia("(min-width: 1024px)").matches) {
        desktopSearchRef.current?.focus();
      } else {
        setMobileSearchOpen(true);
        window.setTimeout(() => mobileInlineSearchRef.current?.focus(), 0);
      }
    };
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;

    const header = headerRef.current;
    if (!header) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const updateMenuPosition = () => {
      if (window.matchMedia("(min-width: 1024px)").matches) {
        setOpen(false);
        return;
      }
      setMobileMenuTop(header.getBoundingClientRect().bottom);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
        return;
      }

      if (event.key !== "Tab") return;
      const focusable = mobileMenuRef.current?.querySelectorAll<HTMLElement>(
        "a[href], input:not([disabled]), button:not([disabled])",
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    updateMenuPosition();
    window.addEventListener("resize", updateMenuPosition);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("resize", updateMenuPosition);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const syncHeight = () => {
      document.documentElement.style.setProperty(
        "--site-header-height",
        `${Math.round(el.getBoundingClientRect().height)}px`,
      );
    };
    syncHeight();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncHeight) : null;
    observer?.observe(el);
    window.addEventListener("resize", syncHeight);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", syncHeight);
    };
  }, []);

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("touchawards-theme", next);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", next === "dark" ? "#712125" : "#fbf7ef");
  }

  function onSearch(e: FormEvent) {
    e.preventDefault();
    void navigate({ to: "/shop", search: { q } });
    setOpen(false);
    setMobileSearchOpen(false);
  }

  const links = [
    { to: "/custom" as const, label: "Custom" },
    { to: "/bulk" as const, label: "Bulk & quotes" },
    { to: "/reviews" as const, label: "Reviews" },
  ];

  const occasionMeta: Record<string, { icon: typeof Briefcase; hint: string }> = {
    corporate: { icon: Briefcase, hint: "Milestone & leadership" },
    school: { icon: GraduationCap, hint: "Prize-giving & honour" },
    sports: { icon: Trophy, hint: "Cups, shields & medals" },
    community: { icon: Users, hint: "Clubs & faith honours" },
    personal: { icon: HeartHandshake, hint: "Retirement & tributes" },
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <Toaster position="top-center" />
      <div className="bg-ink text-cream">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-1.5 text-[11px] sm:px-6 sm:py-2 sm:text-xs">
          <p className="min-w-0 truncate">
            <span className="sm:hidden">{announcement.mobile}</span>
            <span className="hidden sm:inline">{announcement.desktop}</span>
          </p>
          <a
            href={`tel:${BRAND.phoneTel}`}
            className="shrink-0 tabular-nums underline-offset-2 hover:underline"
          >
            {BRAND.phoneDisplay}
          </a>
        </div>
      </div>
      {open ? (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          className="fixed inset-0 z-30 bg-ink/35 backdrop-blur-xs lg:hidden"
          onClick={() => {
            setOpen(false);
            menuButtonRef.current?.focus();
          }}
        />
      ) : null}
      <header
        ref={headerRef}
        className={cn(
          "sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur-sm transition-[box-shadow,border-color,background-color] duration-200",
          scrolled && "header-crystal-scrolled",
        )}
      >
        <div className="mx-auto flex max-w-6xl items-center gap-1.5 px-3 py-2 sm:gap-3 sm:px-6 sm:py-3">
          <button
            ref={menuButtonRef}
            type="button"
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-xl transition-colors sm:size-11 lg:hidden",
              open ? "bg-ink text-cream" : "text-ink hover:bg-paper-deep/60",
            )}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => {
              if (!open) {
                setMobileMenuTop(headerRef.current?.getBoundingClientRect().bottom ?? 0);
              }
              setOpen((v) => !v);
            }}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
          <Link to="/" className="mr-auto flex min-w-0 items-center lg:mr-0">
            <img
              src="/Logo/T-A-logo.png"
              alt="TouchAwards — Recognize, Celebrate, Inspire"
              className="header-brand-logo h-auto w-24 max-w-full shrink-0 object-contain sm:w-32 lg:w-36"
            />
          </Link>
          <nav className="ml-3 hidden items-center gap-1 rounded-full border border-line/70 bg-paper/60 p-1 lg:flex">
            <Link
              to="/"
              className={cn(
                "rounded-full px-3 py-2 text-sm transition-colors",
                path === "/"
                  ? "bg-ink text-cream shadow-sm"
                  : "text-ink-soft hover:bg-paper/80 hover:text-ink",
              )}
            >
              Home
            </Link>
            <Link
              to="/categories"
              className={cn(
                "rounded-full px-3 py-2 text-sm transition-colors",
                path === "/categories" || path.startsWith("/occasion/")
                  ? "bg-ink text-cream shadow-sm"
                  : "text-ink-soft hover:bg-paper/80 hover:text-ink",
              )}
            >
              Categories
            </Link>
            <Link
              to="/shop"
              className={cn(
                "rounded-full px-3 py-2 text-sm transition-colors",
                path === "/shop" || path.startsWith("/shop/")
                  ? "bg-ink text-cream shadow-sm"
                  : "text-ink-soft hover:bg-paper/80 hover:text-ink",
              )}
            >
              Shop
            </Link>
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={cn(
                  "rounded-full px-3 py-2 text-sm transition-colors",
                  path === link.to
                    ? "bg-ink text-cream shadow-sm"
                    : "text-ink-soft hover:bg-paper/80 hover:text-ink",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <form
            onSubmit={onSearch}
            className="ml-auto hidden min-w-0 flex-1 items-center lg:flex lg:max-w-xs"
          >
            <label className="relative w-full">
              <span className="sr-only">Search awards</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone" />
              <input
                ref={desktopSearchRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search awards…"
                list="award-suggestions"
                className="min-h-11 w-full rounded-full border border-line bg-paper/50 pr-9 pl-9 text-sm text-ink outline-none transition-colors placeholder:text-stone focus:border-brass focus:ring-2 focus:ring-brass/25"
              />
              <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-line bg-cream px-1.5 py-0.5 font-mono text-[10px] text-stone xl:inline-block">
                /
              </kbd>
            </label>
          </form>
          <button
            type="button"
            onClick={() => {
              setMobileSearchOpen((v) => {
                const next = !v;
                if (next) window.setTimeout(() => mobileInlineSearchRef.current?.focus(), 0);
                return next;
              });
            }}
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-xl border transition-colors sm:size-11 lg:hidden",
              mobileSearchOpen
                ? "border-brass bg-paper-deep text-ink"
                : "border-line bg-paper/50 text-ink hover:border-brass hover:bg-paper/80",
            )}
            aria-label={mobileSearchOpen ? "Close search" : "Search awards"}
            aria-expanded={mobileSearchOpen}
          >
            <Search className="size-4" />
          </button>
          <Link
            to="/orders"
            className={cn(
              "inline-flex size-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border text-sm font-medium transition-colors sm:size-11 sm:px-3 xl:w-auto",
              hasFocusedMobileBottomBar && "hidden lg:inline-flex",
              path.startsWith("/orders") || path.startsWith("/proof")
                ? "border-ink bg-ink text-cream"
                : "border-line bg-paper/50 text-ink hover:border-brass hover:bg-paper/80",
            )}
            aria-label="Your orders and proofs"
            title="Your orders and proofs"
          >
            <PackageCheck className="size-4" />
            <span className="hidden xl:inline">Orders</span>
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-paper/50 text-ink transition-colors hover:border-brass hover:bg-paper/80 sm:size-11"
            aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            title={theme === "light" ? "Dark theme" : "Light theme"}
          >
            {theme === "light" ? <Moon className="size-4" /> : <Sun className="size-4" />}
          </button>
          <Link
            to="/cart"
            className={cn(
              "relative items-center justify-center gap-2 rounded-xl border border-line bg-paper/50 text-ink transition-colors hover:border-brass hover:bg-paper/80 xl:w-auto xl:px-3",
              hasFocusedMobileBottomBar
                ? "inline-flex size-10 shrink-0 sm:size-11"
                : "hidden size-11 shrink-0 lg:inline-flex",
            )}
            aria-label={count > 0 ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart"}
          >
            <ShoppingBag className="size-5" />
            <span className="hidden text-sm font-medium xl:inline">Cart</span>
            {ready && count > 0 ? (
              <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full border border-paper bg-brass text-[10px] font-semibold text-ink shadow-sm tabular-nums">
                {count}
              </span>
            ) : null}
          </Link>
        </div>
        {mobileSearchOpen ? (
          <div className="border-t border-line bg-paper px-4 py-2.5 lg:hidden">
            <form
              onSubmit={onSearch}
              className="relative mx-auto flex max-w-6xl items-center gap-2"
            >
              <label htmlFor="mobile-header-search" className="sr-only">
                Search awards
              </label>
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone" />
                <input
                  ref={mobileInlineSearchRef}
                  id="mobile-header-search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search trophy, crystal, school, football…"
                  list="award-suggestions"
                  className="min-h-11 w-full rounded-xl border border-line bg-cream pr-3 pl-9 text-base text-ink outline-none focus:border-brass"
                />
              </div>
              <button
                type="submit"
                className="min-h-11 shrink-0 rounded-xl bg-ink px-4 text-sm font-medium text-cream"
              >
                Find
              </button>
            </form>
          </div>
        ) : null}
      </header>
      {open ? (
        <div
          id="mobile-navigation"
          ref={mobileMenuRef}
          role="dialog"
          aria-modal="true"
          aria-label="Browse occasions and support"
          className="mobile-menu-glass fixed inset-x-0 bottom-0 z-50 overflow-y-auto overscroll-contain border-t border-line px-4 pt-4 pb-10 shadow-2xl lg:hidden"
          style={{ top: mobileMenuTop }}
        >
          <div className="mx-auto max-w-2xl space-y-5">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setMobileSearchOpen(true);
                window.setTimeout(() => mobileInlineSearchRef.current?.focus(), 60);
              }}
              className="surface-card flex min-h-12 w-full items-center gap-3 rounded-2xl border border-line px-4 text-left text-sm text-stone shadow-2xs transition-colors hover:border-brass"
            >
              <Search className="size-4 shrink-0 text-brass-deep" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">Search trophies, crystal, plaques…</span>
              <span className="shrink-0 rounded-lg bg-paper-deep px-2.5 py-1 font-mono text-[11px] font-semibold text-brass-deep">
                Find
              </span>
            </button>

            <nav aria-label="Mobile directory" className="space-y-5">
              <section aria-labelledby="mobile-occasions-heading">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <h2
                    id="mobile-occasions-heading"
                    className="font-mono text-[11px] font-semibold tracking-[0.16em] text-stone uppercase"
                  >
                    Browse by occasion
                  </h2>
                  <Link
                    to="/categories"
                    className="inline-flex items-center gap-0.5 text-xs font-semibold text-brass-deep hover:underline"
                  >
                    View all <ChevronRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {occasions.map((occasion) => {
                    const meta = occasionMeta[occasion.id];
                    const Icon = meta?.icon ?? Award;
                    const active = path === `/occasion/${occasion.id}`;
                    return (
                      <Link
                        key={occasion.id}
                        to="/occasion/$slug"
                        params={{ slug: occasion.id }}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-[4.25rem] items-center gap-2.5 rounded-2xl border p-2.5 transition-colors",
                          active
                            ? "border-brass bg-paper-deep text-ink shadow-2xs"
                            : "surface-card border-line text-ink hover:border-brass",
                        )}
                      >
                        <span className="surface-soft grid size-9 shrink-0 place-items-center rounded-xl border border-line/70 text-brass-deep">
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-ink">
                            {occasion.short}
                          </span>
                          <span className="block truncate text-[11px] text-ink-soft">
                            {meta?.hint ?? "Explore pieces"}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                  <Link
                    to="/categories"
                    aria-current={path === "/categories" ? "page" : undefined}
                    className={cn(
                      "flex min-h-[4.25rem] items-center gap-2.5 rounded-2xl border p-2.5 transition-colors",
                      path === "/categories"
                        ? "border-ink bg-ink text-cream"
                        : "border-brass/40 bg-paper-deep/70 text-ink hover:border-brass",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-9 shrink-0 place-items-center rounded-xl",
                        path === "/categories" ? "bg-white/15 text-cream" : "bg-ink text-cream",
                      )}
                    >
                      <LayoutGrid className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">All Awards</span>
                      <span
                        className={cn(
                          "block truncate text-[11px]",
                          path === "/categories" ? "text-cream/80" : "text-ink-soft",
                        )}
                      >
                        Full catalog
                      </span>
                    </span>
                  </Link>
                </div>
              </section>

              <section aria-labelledby="mobile-quick-jumps-heading">
                <h2
                  id="mobile-quick-jumps-heading"
                  className="mb-2 font-mono text-[11px] font-semibold tracking-[0.16em] text-stone uppercase"
                >
                  Quick filters
                </h2>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <Link
                    to="/shop"
                    search={{ ready: "1" }}
                    className="surface-card inline-flex min-h-10 shrink-0 items-center rounded-full border border-line px-3.5 text-xs font-medium text-ink transition-colors hover:border-brass"
                  >
                    48h Express Blanks
                  </Link>
                  <Link
                    to="/shop"
                    search={{ budget: "under-3500" }}
                    className="surface-card inline-flex min-h-10 shrink-0 items-center rounded-full border border-line px-3.5 text-xs font-medium text-ink transition-colors hover:border-brass"
                  >
                    Under KSh 3,500
                  </Link>
                  <Link
                    to="/shop"
                    search={{ kenyan: "1" }}
                    className="surface-card inline-flex min-h-10 shrink-0 items-center rounded-full border border-line px-3.5 text-xs font-medium text-ink transition-colors hover:border-brass"
                  >
                    Kenyan Craft
                  </Link>
                  <Link
                    to="/shop"
                    search={{ sort: "best" }}
                    className="surface-card inline-flex min-h-10 shrink-0 items-center rounded-full border border-line px-3.5 text-xs font-medium text-ink transition-colors hover:border-brass"
                  >
                    Best Sellers
                  </Link>
                </div>
              </section>

              <section aria-labelledby="mobile-more-heading">
                <h2
                  id="mobile-more-heading"
                  className="mb-2 font-mono text-[11px] font-semibold tracking-[0.16em] text-stone uppercase"
                >
                  Orders, guides &amp; support
                </h2>
                <div className="surface-card divide-y divide-line/60 overflow-hidden rounded-2xl border border-line">
                  {[
                    { to: "/orders" as const, label: "Your orders & proofs", icon: PackageCheck },
                    { to: "/schools" as const, label: "For schools & sports", icon: Trophy },
                    { to: "/reviews" as const, label: "Client reviews", icon: Star },
                    { to: "/help" as const, label: "Delivery & proofing help", icon: Truck },
                    {
                      to: "/inspiration" as const,
                      label: "Engraving & award guides",
                      icon: BookOpen,
                    },
                    { to: "/contact" as const, label: "Request written quote", icon: FileText },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = path === item.to || path.startsWith(`${item.to}/`);
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-12 items-center gap-3 px-4 text-sm font-medium transition-colors",
                          active ? "bg-paper-deep text-ink" : "text-ink hover:bg-paper-deep/50",
                        )}
                      >
                        <Icon className="size-4 shrink-0 text-brass-deep" aria-hidden="true" />
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        <ChevronRight className="size-4 shrink-0 text-stone" aria-hidden="true" />
                      </Link>
                    );
                  })}
                </div>
              </section>

              <div className="surface-soft flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/80 p-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <MapPin className="size-4 shrink-0 text-brass-deep" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">
                      Park Towers showroom, Nairobi CBD
                    </p>
                    <p className="truncate text-[11px] text-ink-soft">{BRAND.hours}</p>
                  </div>
                </div>
                <a
                  href={`tel:${BRAND.phoneTel}`}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-ink px-3.5 text-xs font-semibold text-cream tabular-nums"
                >
                  <Phone className="size-3.5" aria-hidden="true" />
                  Call desk
                </a>
              </div>
            </nav>
          </div>
        </div>
      ) : null}
      <datalist id="award-suggestions">
        <option value="employee of the month" />
        <option value="long service" />
        <option value="school prize-giving" />
        <option value="football" />
        <option value="crystal" />
        <option value="Kenyan" />
        <option value="retirement" />
      </datalist>
      <main className={cn("flex-1", ready && compare.length > 0 && "pb-20")}>{children}</main>
      {ready && compare.length > 0 ? (
        <div
          className={cn(
            "sticky-bar-glass fixed inset-x-0 z-30 border-t border-brass/35 text-ink",
            hasStickyMobileBar ? "bottom-[4.5rem] lg:bottom-0" : "bottom-0",
          )}
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            <p className="text-sm font-medium">
              <span className="font-mono text-brass-deep">{compare.length}/3</span> awards ready to
              compare
            </p>
            <div className="flex items-center gap-2">
              <Link
                to="/compare"
                className="brass-sheen inline-flex min-h-11 items-center rounded-lg bg-brass px-4 text-sm font-medium text-[#26090c]"
              >
                Compare now
              </Link>
            </div>
          </div>
        </div>
      ) : null}
      {path === "/" ? (
        <footer
          className={cn(
            "border-t border-line bg-ink text-cream",
            showBottomNav && "pb-24 lg:pb-0",
            compare.length > 0 && "pb-28 lg:pb-16",
          )}
        >
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="mb-5 inline-flex max-w-full rounded-lg bg-[#fffdf8] p-2.5">
                <img
                  src="/Logo/T-A-logo.png"
                  alt="TouchAwards — Recognize, Celebrate, Inspire"
                  className="h-auto w-56 max-w-full object-contain"
                />
              </div>
              <p className="max-w-sm text-sm text-cream/85">
                Personalised trophies and awards for teams, schools and special moments. We help you
                get the wording right and confirm timing before engraving.
              </p>
              <p className="mt-4 text-sm text-cream/85">
                {BRAND.address}
                <br />
                {BRAND.hours}
                <br />
                <a className="underline" href={`mailto:${BRAND.email}`}>
                  {BRAND.email}
                </a>
              </p>
            </div>
            <div className="text-sm">
              <p className="mb-2 text-xs tracking-widest text-brass uppercase">Shop</p>
              {occasions.map((o) => (
                <Link
                  key={o.id}
                  to="/occasion/$slug"
                  params={{ slug: o.id }}
                  className="block py-1 text-cream/80 hover:text-cream"
                >
                  {o.title}
                </Link>
              ))}
            </div>
            <div className="text-sm">
              <p className="mb-2 text-xs tracking-widest text-brass uppercase">Help</p>
              <Link to="/help" className="block py-1 text-cream/80 hover:text-cream">
                Delivery & proofing
              </Link>
              <Link to="/about" className="block py-1 text-cream/80 hover:text-cream">
                About us
              </Link>
              <Link to="/contact" className="block py-1 text-cream/80 hover:text-cream">
                Request a quote
              </Link>
              <Link to="/orders" className="block py-1 text-cream/80 hover:text-cream">
                Your orders
              </Link>
              <Link
                to="/legal/$page"
                params={{ page: "terms" }}
                className="block py-1 text-cream/80 hover:text-cream"
              >
                Terms
              </Link>
              <Link
                to="/legal/$page"
                params={{ page: "privacy" }}
                className="block py-1 text-cream/80 hover:text-cream"
              >
                Privacy
              </Link>
              <Link
                to="/legal/$page"
                params={{ page: "returns" }}
                className="block py-1 text-cream/80 hover:text-cream"
              >
                Returns
              </Link>
              <a className="block py-1 text-cream/80 hover:text-cream" href={BRAND.sisterUrl}>
                TouchGift
              </a>
            </div>
          </div>
          <div className="border-t border-ink-soft">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-cream/75 sm:px-6">
              <p>M-Pesa · Visa · Mastercard · Invoice for approved accounts</p>
              <p>
                © {new Date().getFullYear()} {BRAND.parent}
              </p>
            </div>
          </div>
        </footer>
      ) : (
        <footer
          className={cn(
            "border-t border-line bg-paper text-ink-soft",
            hasStickyMobileBar && "pb-24 lg:pb-0",
            compare.length > 0 && "pb-28 lg:pb-16",
          )}
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs sm:px-6">
            <p className="text-ink-soft">
              {BRAND.address} ·{" "}
              <a
                href={`tel:${BRAND.phoneTel}`}
                className="font-medium text-ink underline-offset-2 hover:underline"
              >
                {BRAND.phoneDisplay}
              </a>
            </p>
            <nav
              aria-label="Footer quick links"
              className="flex flex-wrap items-center gap-x-4 gap-y-2"
            >
              <Link to="/orders" className="hover:text-ink hover:underline">
                Your orders
              </Link>
              <Link to="/schools" className="hover:text-ink hover:underline">
                Schools &amp; sports
              </Link>
              <Link to="/help" className="hover:text-ink hover:underline">
                Delivery &amp; proofing
              </Link>
              <Link to="/contact" className="hover:text-ink hover:underline">
                Request a quote
              </Link>
              <Link
                to="/legal/$page"
                params={{ page: "terms" }}
                className="hover:text-ink hover:underline"
              >
                Terms
              </Link>
            </nav>
          </div>
        </footer>
      )}
      {showBottomNav ? (
        <nav
          aria-label="Primary mobile navigation"
          className="fixed inset-x-3 bottom-[calc(0.65rem+env(safe-area-inset-bottom,0px))] z-40 lg:hidden"
        >
          <div className="mobile-bottom-nav-glass mx-auto flex max-w-md items-center gap-1 rounded-[26px] border p-1.5">
            {[
              {
                to: "/" as const,
                label: "Home",
                icon: Home,
                active: path === "/",
                badge: 0,
              },
              {
                to: "/shop" as const,
                label: "Shop",
                icon: Award,
                active:
                  path === "/shop" ||
                  path.startsWith("/shop/") ||
                  path === "/categories" ||
                  path.startsWith("/occasion/"),
                badge: 0,
              },
              {
                to: "/custom" as const,
                label: "Studio",
                icon: Sparkles,
                active: path === "/custom",
                badge: 0,
              },
              {
                to: "/bulk" as const,
                label: "Bulk",
                icon: Layers,
                active: path === "/bulk",
                badge: 0,
              },
              {
                to: "/cart" as const,
                label: "Cart",
                icon: ShoppingBag,
                active: path === "/cart",
                badge: ready ? count : 0,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  aria-current={tab.active ? "page" : undefined}
                  aria-label={
                    tab.badge > 0
                      ? `${tab.label}, ${tab.badge} ${tab.badge === 1 ? "item" : "items"}`
                      : tab.label
                  }
                  className={cn(
                    "relative flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 transition-all duration-200",
                    tab.active
                      ? "bg-ink text-cream shadow-sm"
                      : "text-ink-soft hover:bg-paper-deep/70 hover:text-ink",
                  )}
                >
                  <span className="relative">
                    <Icon className="size-[1.15rem] shrink-0" aria-hidden="true" />
                    {tab.badge > 0 ? (
                      <span
                        className={cn(
                          "absolute -top-1.5 -right-2.5 grid min-w-4 h-4 place-items-center rounded-full px-1 text-[10px] font-bold leading-none tabular-nums shadow-xs",
                          tab.active
                            ? "bg-brass text-[#230c0f]"
                            : "bg-brass text-[#230c0f] ring-2 ring-paper",
                        )}
                      >
                        {tab.badge > 99 ? "99+" : tab.badge}
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      "text-[11px] leading-none whitespace-nowrap",
                      tab.active ? "font-semibold" : "font-medium",
                    )}
                  >
                    {tab.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      ) : null}
      {!open && path !== "/custom" ? (
        <a
          href={waLink(WHATSAPP_ENQUIRY_TEMPLATE)}
          className={cn(
            "fixed right-3.5 z-40 grid size-11 place-items-center rounded-full bg-[#25d366] text-white shadow-[0_8px_24px_rgb(37_211_102/38%)] transition-[transform,box-shadow] hover:-translate-y-1 hover:shadow-[0_12px_30px_rgb(37_211_102/48%)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#25d366] sm:right-6 lg:size-14",
            compare.length > 0 && hasStickyMobileBar
              ? "bottom-40 lg:bottom-20"
              : compare.length > 0 || hasStickyMobileBar
                ? "bottom-[calc(5.15rem+env(safe-area-inset-bottom,0px))] lg:bottom-6"
                : "bottom-6",
          )}
          aria-label="Chat with us on WhatsApp"
          title="Chat with us on WhatsApp"
        >
          <MessageCircle className="size-5 lg:size-7" aria-hidden="true" />
          <Phone className="absolute size-2.5 lg:size-3.5" strokeWidth={2.5} aria-hidden="true" />
        </a>
      ) : null}
    </div>
  );
}
