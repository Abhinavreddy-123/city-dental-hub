import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, X, Phone, Languages, Check } from "lucide-react";
import { SITE } from "@/lib/site";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { LOCALES, LOCALE_LABELS } from "@/lib/i18n/locale";

export function ToothIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2.5c-1.9 0-2.6 1-4.4 1-1.5 0-3.1.9-3.1 3.2 0 2.9 1.3 4 1.6 6.3.3 2.3.8 8.5 2.9 8.5 2.1 0 1.2-6.5 3-6.5s.9 6.5 3 6.5c2.1 0 2.6-6.2 2.9-8.5.3-2.3 1.6-3.4 1.6-6.3 0-2.3-1.6-3.2-3.1-3.2-1.8 0-2.5-1-4.4-1z" />
    </svg>
  );
}

const NAV = [
  { to: "/", key: "home" },
  { to: "/about", key: "about" },
  { to: "/services", key: "services" },
  { to: "/reviews", key: "reviews" },
  { to: "/gallery", key: "gallery" },
  { to: "/faq", key: "faq" },
  { to: "/contact", key: "contact" },
] as const;

export function LanguageSwitcher() {
  const { locale, setLocale, t } = useLanguage();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`${t.common.language}: ${LOCALE_LABELS[locale].name}`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-sm font-semibold text-foreground hover:bg-secondary"
        >
          <Languages className="h-4 w-4 text-primary" aria-hidden="true" />
          {LOCALE_LABELS[locale].name}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {LOCALES.map((l) => (
          <DropdownMenuItem key={l} lang={l} onSelect={() => setLocale(l)} className="justify-between gap-6">
            {LOCALE_LABELS[l].name}
            {l === locale && <Check className="h-4 w-4 text-primary" aria-hidden="true" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const { t } = useLanguage();
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2 font-semibold" aria-label={SITE.name}>
          <span
            className="grid h-10 w-10 place-items-center rounded-full text-on-brand shadow-sm"
            style={{ background: "var(--gradient-logo)" }}
          >
            <ToothIcon className="h-5 w-5" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-display text-lg font-semibold tracking-tight">{SITE.name}</span>
            <span className="text-[11px] font-medium text-muted-foreground">
              {t.header.tagline}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.to === "/" }}
              className="rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground"
              activeProps={{ className: "bg-secondary text-secondary-foreground" }}
            >
              {t.nav[item.key]}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <a
            href={`tel:${SITE.callNow}`}
            className="hidden items-center gap-2 whitespace-nowrap rounded-full border border-primary/30 px-3 py-1.5 text-sm font-semibold text-primary hover:bg-primary/5 xl:inline-flex"
          >
            <Phone className="h-3.5 w-3.5" /> {SITE.callNowDisplay}
          </a>
          <Button asChild variant="gradient" size="sm" className="hidden lg:inline-flex">
            <Link to="/book">{t.common.book}</Link>
          </Button>
          <button
            className="rounded-md p-2 lg:hidden"
            onClick={() => setOpen((s) => !s)}
            aria-label={t.common.toggleMenu}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      <div className={cn("lg:hidden", open ? "block" : "hidden")}>
        <div className="space-y-1 border-t border-border/60 bg-background px-4 py-3">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className="block rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
            >
              {t.nav[item.key]}
            </Link>
          ))}
          <Button asChild variant="gradient" className="mt-2 w-full">
            <Link to="/book" onClick={() => setOpen(false)}>{t.common.book}</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}