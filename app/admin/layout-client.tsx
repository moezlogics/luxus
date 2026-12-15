"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRightLeft,
  Car,
  ExternalLink,
  FileText,
  FolderTree,
  HeartPulse,
  Home,
  Inbox,
  Languages,
  LayoutDashboard,
  LayoutList,
  Lock,
  LogOut,
  Menu,
  MessageCircleQuestion,
  Newspaper,
  Phone,
  SearchCheck,
  Settings,
  Star,
  Tag,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminAuthGuard } from "./AdminAuthGuard";
import { currencies } from "@/i18n";
import { useCurrency } from "@/lib/contexts/CurrencyContext";
import { useAdminTranslation, setAdminLocale } from "@/lib/admin-translations";
import { API } from "@/lib/api";
import { useIsSuperAdmin } from "@/hooks/useIsSuperAdmin";

type NavItem = { href: string; label: string; icon: LucideIcon; badge?: number };
type NavGroup = { label: string; items: NavItem[] };

function applyAdminLocale(locale: "en" | "ar") {
  document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  document.documentElement.lang = locale;
  document.body.classList.toggle("font-cairo", locale === "ar");
  document.body.classList.toggle("font-inter", locale !== "ar");
}

export default function AdminLayoutClient({ children }: { children: React.ReactNode }) {
  const isSuperAdmin = useIsSuperAdmin();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { currency, setCurrency } = useCurrency();
  const { t, locale, setLocale } = useAdminTranslation();
  const isLogin = pathname === "/admin/login";

  useEffect(() => {
    const saved = localStorage.getItem("adminLocale");
    if (saved === "en" || saved === "ar") {
      setLocale(saved);
      applyAdminLocale(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isLogin) return;
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/admin/login");
      return;
    }
    API.get({ url: "/api/auth/me", auth: true }).then((res) => {
      if (res.logout) {
        localStorage.removeItem("token");
        router.push("/admin/login");
      }
    });
  }, [isLogin, router]);

  useEffect(() => setOpen(false), [pathname]);

  const { data: leadCounts } = useQuery({
    queryKey: ["admin-leads", "nav-count"],
    queryFn: () => API.queryGet<{ counts: Record<string, number> }>({ url: "/api/admin/leads?status=NEW", auth: true }),
    enabled: !isLogin,
    refetchInterval: 120_000,
  });
  const newLeads = leadCounts?.counts?.NEW ?? 0;

  const groups = useMemo<NavGroup[]>(() => {
    const g: NavGroup[] = [
      {
        label: "",
        items: [
          { href: "/admin", label: t("admin.dashboard"), icon: LayoutDashboard },
          { href: "/admin/leads", label: "Booking requests", icon: Inbox, badge: newLeads },
          { href: "/admin/audit", label: "Content health", icon: HeartPulse },
        ],
      },
      {
        label: "Fleet",
        items: [
          { href: "/admin/cars", label: t("admin.cars"), icon: Car },
          { href: "/admin/brands", label: t("admin.brands"), icon: Tag },
          { href: "/admin/categories", label: t("admin.categories"), icon: FolderTree },
        ],
      },
      {
        label: "Content",
        items: [
          { href: "/admin/home-hero", label: "Homepage top", icon: Home },
          { href: "/admin/home-sections", label: "Homepage sections", icon: LayoutList },
          { href: "/admin/blog", label: t("admin.blog.title"), icon: Newspaper },
          { href: "/admin/pages", label: "Pages", icon: FileText },
          { href: "/admin/testimonials", label: "Customer reviews", icon: Star },
          { href: "/admin/faq", label: "FAQ", icon: MessageCircleQuestion },
        ],
      },
      {
        label: "SEO & languages",
        items: [
          { href: "/admin/metadata", label: "Page titles", icon: SearchCheck },
          { href: "/admin/redirects", label: "Redirects", icon: ArrowRightLeft },
          { href: "/admin/translations", label: "Arabic translations", icon: Languages },
        ],
      },
      {
        label: "Settings",
        items: [
          { href: "/admin/settings", label: "Site settings", icon: Settings },
          { href: "/admin/contacts", label: "Phone & WhatsApp", icon: Phone },
          ...(isSuperAdmin ? [{ href: "/admin/users", label: t("admin.users.title"), icon: Users }] : []),
          { href: "/admin/change-password", label: t("admin.changePassword"), icon: Lock },
        ],
      },
    ];
    return g;
  }, [isSuperAdmin, newLeads, t]);

  if (isLogin) return <>{children}</>;

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`));

  const changeLocale = (l: "en" | "ar") => {
    setAdminLocale(l);
    setLocale(l);
    applyAdminLocale(l);
    window.dispatchEvent(new Event("localechange"));
  };

  const logout = () => {
    localStorage.removeItem("token");
    router.push("/admin/login");
  };

  const renderNav = (drawer: boolean) => (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-14 items-center justify-between px-4", drawer && "pe-14")}>
        <Link href="/admin" className="font-semibold tracking-tight">
          Luxus Admin
        </Link>
        <a href="/" target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          View site <ExternalLink className="h-3 w-3" />
        </a>
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4 pt-1" aria-label="Admin">
        {groups.map((group) => (
          <div key={group.label || "main"}>
            {group.label && <p className="mb-1 px-2 text-xs font-medium text-muted-foreground">{group.label}</p>}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors",
                        active ? "bg-foreground text-background" : "text-foreground/80 hover:bg-accent hover:text-foreground",
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden />
                      <span className="flex-1 truncate">{item.label}</span>
                      {!!item.badge && (
                        <span className={cn("rounded-full px-1.5 text-xs font-medium tabular-nums", active ? "bg-background text-foreground" : "bg-amber-500 text-white")}>
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="space-y-2 border-t p-3">
        <div className="flex gap-2">
          <label className="flex-1">
            <span className="sr-only">{t("admin.language")}</span>
            <select
              value={locale}
              onChange={(e) => changeLocale(e.target.value as "en" | "ar")}
              className="h-8 w-full rounded-md border bg-background px-2 text-xs"
            >
              <option value="en">Admin in English</option>
              <option value="ar">Admin in Arabic</option>
            </select>
          </label>
          <label>
            <span className="sr-only">{t("admin.currency")}</span>
            <select value={currency} onChange={(e) => setCurrency(e.target.value as typeof currency)} className="h-8 rounded-md border bg-background px-2 text-xs">
              {currencies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button onClick={logout} className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-sm text-foreground/80 hover:bg-accent hover:text-foreground">
          <LogOut className="h-4 w-4" aria-hidden />
          {t("admin.logout")}
        </button>
      </div>
    </div>
  );

  return (
    <AdminAuthGuard>
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/95 px-4 backdrop-blur lg:hidden">
          <Link href="/admin" className="font-semibold tracking-tight">
            Luxus Admin
          </Link>
          <button onClick={() => setOpen(true)} className="relative rounded-md p-2 hover:bg-accent" aria-label="Open menu" aria-expanded={open}>
            <Menu className="h-5 w-5" />
            {newLeads > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-500" aria-hidden />}
          </button>
        </header>

        <aside className="fixed inset-y-0 start-0 z-40 hidden w-64 border-e bg-card lg:block">{renderNav(false)}</aside>

        {open && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
            <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
            <div className="absolute inset-y-0 start-0 w-72 max-w-[85vw] bg-card shadow-xl">
              <button onClick={() => setOpen(false)} className="absolute end-2 top-2.5 rounded-md p-2 hover:bg-accent" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
              {renderNav(true)}
            </div>
          </div>
        )}

        <main className="lg:ps-64">
          <div className="p-4 sm:p-6">{children}</div>
        </main>
      </div>
    </AdminAuthGuard>
  );
}
