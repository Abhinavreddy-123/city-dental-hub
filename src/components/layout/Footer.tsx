import { Link } from "@tanstack/react-router";
import { MapPin, Phone, Clock } from "lucide-react";
import { ToothIcon } from "./Header";
import { SITE } from "@/lib/site";
import { TELUGU_NAME } from "@/lib/seo";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="border-t border-border/60 bg-surface-tint">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="grid h-10 w-10 place-items-center rounded-full text-on-brand shadow-sm"
              style={{ background: "var(--gradient-logo)" }}
            >
              <ToothIcon className="h-5 w-5" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-display text-lg font-semibold">{SITE.name}</span>
              <span lang="te" className="text-sm text-muted-foreground">{TELUGU_NAME}</span>
            </span>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            {t.footer.blurb}
          </p>
         
        </div>

        <div>
          <h3 className="font-display text-base font-semibold">{t.footer.quickLinks}</h3>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li><Link to="/about" className="hover:text-primary">{t.nav.about}</Link></li>
            <li><Link to="/services" className="hover:text-primary">{t.nav.services}</Link></li>
            <li><Link to="/reviews" className="hover:text-primary">{t.footer.patientReviews}</Link></li>
            <li><Link to="/book" className="hover:text-primary">{t.common.book}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-base font-semibold">{t.footer.reachUs}</h3>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span>{t.footer.address}</span></li>
            <li className="flex gap-2"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><a href={`tel:${SITE.callNow}`} className="hover:text-primary">{SITE.callNowDisplay}</a></li>
            <li className="flex gap-2"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span>{t.common.monSat} · {t.common.hoursValue}<br/>{t.common.sunday} · {t.common.closed}</span></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-base font-semibold">{t.footer.help}</h3>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li><Link to="/faq" className="hover:text-primary">{t.nav.faq}</Link></li>
            <li><Link to="/contact" className="hover:text-primary">{t.nav.contact}</Link></li>
            <li><Link to="/privacy" className="hover:text-primary">{t.footer.privacy}</Link></li>
            <li><Link to="/terms" className="hover:text-primary">{t.footer.terms}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60 py-5 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {t.footer.rights}
      </div>
    </footer>
  );
}