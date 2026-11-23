import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Menu, MessageCircle, Moon, Search, ShoppingBag, Sun, X } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Toaster } from "sonner";
import { BRAND, waLink } from "@/lib/brand";
import { OCCASIONS } from "@/lib/catalog";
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
  const ready = useHydratedShop();
  const count = useShop((s) => s.cart.reduce((sum, line) => sum + line.qty, 0));
  const compare = useShop((s) => s.compare);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("light");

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
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      "content",
      next === "dark" ? "#712125" : "#fbf7ef",
    );
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("touchawards-theme", next);
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      "content",
      next === "dark" ? "#712125" : "#fbf7ef",
    );
  }

  function onSearch(e: FormEvent) {
    e.preventDefault();
    void navigate({ to: "/shop", search: { q } });
    setOpen(false);
  }

  const links = [
    { to: "/custom" as const, label: "Custom" },
    { to: "/bulk" as const, label: "Bulk & quotes" },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Toaster position="top-center" />
      <div className="bg-ink text-cream">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 text-xs sm:px-6">
          <p>Proof before we cut · Stocked blanks ship next working day in Nairobi</p>
          <a href={`tel:${BRAND.phoneTel}`} className="tabular-nums underline-offset-2 hover:underline">
            {BRAND.phoneDisplay}
          </a>
        </div>
      </div>
      <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            className="grid size-11 place-items-center lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
          <Link to="/" className="mr-auto flex items-center gap-2 lg:mr-0">
            <span className="grid size-9 place-items-center border border-brass font-display text-lg text-brass">
              T
            </span>
            <span className="leading-tight">
              <span className="block font-display text-lg">TouchAwards</span>
              <span className="hidden text-xs text-stone sm:block">Nairobi</span>
            </span>
          </Link>
          <nav className="ml-6 hidden items-center gap-5 lg:flex">
            <Link
              to="/"
              className={cn(
                "border-b-2 py-2 text-sm transition-colors",
                path === "/"
                  ? "border-brass text-ink"
                  : "border-transparent text-ink-soft hover:border-line hover:text-ink",
              )}
            >
              Hub
            </Link>
            <Link
              to="/categories"
              className={cn(
                "border-b-2 py-2 text-sm transition-colors",
                path === "/categories" ||
                  path.startsWith("/occasion/")
                  ? "border-brass text-ink"
                  : "border-transparent text-ink-soft hover:border-line hover:text-ink",
              )}
            >
              Categories
            </Link>
            <Link
              to="/shop"
              className={cn(
                "border-b-2 py-2 text-sm transition-colors",
                path === "/shop" || path.startsWith("/shop/")
                  ? "border-brass text-ink"
                  : "border-transparent text-ink-soft hover:border-line hover:text-ink",
              )}
            >
              Shop
            </Link>
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={cn(
                  "border-b-2 py-2 text-sm transition-colors",
                  path === link.to
                    ? "border-brass text-ink"
                    : "border-transparent text-ink-soft hover:border-line hover:text-ink",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <form onSubmit={onSearch} className="ml-auto hidden min-w-0 flex-1 items-center lg:flex lg:max-w-xs">
            <label className="relative w-full">
              <span className="sr-only">Search awards</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Employee of the month"
                list="award-suggestions"
                className="min-h-11 w-full border border-line bg-cream pr-3 pl-9 text-sm outline-none focus:border-brass"
              />
            </label>
          </form>
          <button
            type="button"
            onClick={toggleTheme}
            className="grid size-11 place-items-center border border-line bg-cream text-ink transition-colors hover:border-brass"
            aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            title={theme === "light" ? "Dark theme" : "Light theme"}
          >
            {theme === "light" ? <Moon className="size-4" /> : <Sun className="size-4" />}
          </button>
          <a
            href={waLink("Hello TouchAwards, I need help choosing an award.")}
            className="grid size-11 place-items-center text-ink"
            aria-label="WhatsApp"
          >
            <MessageCircle className="size-5" />
          </a>
          <Link to="/cart" className="relative grid size-11 place-items-center" aria-label="Cart">
            <ShoppingBag className="size-5" />
            <span className="absolute top-1 right-1 grid min-w-5 place-items-center bg-brass px-1 text-xs text-cream tabular-nums">
              {ready ? count : 0}
            </span>
          </Link>
        </div>
        {open ? (
          <div className="border-t border-line bg-cream px-4 py-4 lg:hidden">
            <form onSubmit={onSearch} className="mb-4">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search awards"
                className="min-h-11 w-full border border-line bg-paper px-3 text-base outline-none focus:border-brass"
              />
            </form>
            <div className="grid gap-1">
              <Link
                to="/"
                className={cn(
                  "min-h-11 py-2 text-lg font-display",
                  path === "/" && "text-brass-deep",
                )}
              >
                Hub
              </Link>
              <Link
                to="/categories"
                className={cn(
                  "min-h-11 py-2 text-lg font-display",
                  (path === "/categories" || path.startsWith("/occasion/")) && "text-brass-deep",
                )}
              >
                Categories
              </Link>
              <Link
                to="/shop"
                className={cn(
                  "min-h-11 py-2 text-lg font-display",
                  (path === "/shop" || path.startsWith("/shop/")) && "text-brass-deep",
                )}
              >
                Shop
              </Link>
              {OCCASIONS.map((occasion) => (
                <Link
                  key={occasion.id}
                  to="/occasion/$slug"
                  params={{ slug: occasion.id }}
                  className="min-h-11 py-2 text-lg font-display"
                >
                  {occasion.short}
                </Link>
              ))}
              {links.map((link) => (
                <Link key={link.to} to={link.to} className="min-h-11 py-2 text-lg font-display">
                  {link.label}
                </Link>
              ))}
              <Link to="/schools" className="min-h-11 py-2 text-lg font-display">
                Schools & sports
              </Link>
              <Link to="/orders" className="min-h-11 py-2 text-lg font-display">
                Your orders
              </Link>
              <Link to="/inspiration" className="min-h-11 py-2 text-lg font-display">
                Guides
              </Link>
            </div>
          </div>
        ) : null}
      </header>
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
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink text-cream">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <p className="text-sm">{compare.length} selected to compare</p>
            <Link to="/compare" className="min-h-11 bg-brass px-4 py-2 text-sm text-cream">
              Compare
            </Link>
          </div>
        </div>
      ) : null}
      {path === "/" ? (
      <footer className={cn("border-t border-line bg-ink text-cream", compare.length > 0 && "pb-16")}>
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
          <div className="md:col-span-2">
            <p className="font-display text-2xl">TouchAwards</p>
            <p className="mt-2 max-w-sm text-sm text-paper-deep">
              The awards house of {BRAND.parent}. Engraved, proofed, and sent in time for the room.
            </p>
            <p className="mt-4 text-sm text-paper-deep">
              {BRAND.address}
              <br />
              {BRAND.hours}
              <br />
              <a className="underline" href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
            </p>
          </div>
          <div className="text-sm">
            <p className="mb-2 text-xs tracking-widest text-brass uppercase">Shop</p>
            {OCCASIONS.map((o) => (
              <Link key={o.id} to="/occasion/$slug" params={{ slug: o.id }} className="block py-1 text-paper-deep hover:text-cream">
                {o.title}
              </Link>
            ))}
          </div>
          <div className="text-sm">
            <p className="mb-2 text-xs tracking-widest text-brass uppercase">Help</p>
            <Link to="/help" className="block py-1 text-paper-deep hover:text-cream">Delivery & proofing</Link>
            <Link to="/about" className="block py-1 text-paper-deep hover:text-cream">Why us</Link>
            <Link to="/contact" className="block py-1 text-paper-deep hover:text-cream">Request a quote</Link>
            <Link to="/orders" className="block py-1 text-paper-deep hover:text-cream">Your orders</Link>
            <Link to="/legal/$page" params={{ page: "terms" }} className="block py-1 text-paper-deep hover:text-cream">Terms</Link>
            <Link to="/legal/$page" params={{ page: "privacy" }} className="block py-1 text-paper-deep hover:text-cream">Privacy</Link>
            <Link to="/legal/$page" params={{ page: "returns" }} className="block py-1 text-paper-deep hover:text-cream">Returns</Link>
            <a className="block py-1 text-paper-deep hover:text-cream" href={BRAND.sisterUrl}>TouchGift</a>
          </div>
        </div>
        <div className="border-t border-ink-soft">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-stone sm:px-6">
            <p>M-Pesa · Visa · Mastercard · Invoice for approved accounts</p>
            <p>© {new Date().getFullYear()} {BRAND.parent}</p>
          </div>
        </div>
      </footer>
      ) : null}
    </div>
  );
}
