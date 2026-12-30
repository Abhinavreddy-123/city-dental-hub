import { describe, expect, it } from "bun:test";
import { BLOCKED_MESSAGE, RATE_LIMIT_MESSAGE, SLOT_TAKEN_MESSAGE } from "@/lib/booking.server";
import { DOCTOR_UNAVAILABLE_MESSAGE } from "@/lib/doctor-availability.server";
import { translateServerMessage } from "@/lib/i18n/LanguageProvider";
import { en } from "@/lib/i18n/dict.en";
import { te } from "@/lib/i18n/dict.te";
import { hi } from "@/lib/i18n/dict.hi";
import { parseLocale } from "@/lib/i18n/locale";
import { DOCTORS, SERVICES } from "@/lib/site";

const SERVER_MESSAGES = [BLOCKED_MESSAGE, SLOT_TAKEN_MESSAGE, RATE_LIMIT_MESSAGE, DOCTOR_UNAVAILABLE_MESSAGE];

describe("website languages", () => {
  it("translates every booking message the server can show a patient", () => {
    for (const message of SERVER_MESSAGES) {
      expect(translateServerMessage("en", message)).toBe(message);
      for (const locale of ["te", "hi"] as const) {
        const translated = translateServerMessage(locale, message);
        expect(translated, `${locale}: ${message}`).not.toBe(message);
        expect(translated.length).toBeGreaterThan(0);
      }
    }
  });

  it("passes unknown server messages through unchanged", () => {
    expect(translateServerMessage("te", "Some new message")).toBe("Some new message");
  });

  it("has every service, doctor and FAQ in Telugu and Hindi", () => {
    for (const dict of [te, hi]) {
      for (const s of SERVICES) {
        expect(dict.servicesData[s.slug]?.features.length, s.slug).toBe(s.features.length);
      }
      for (const d of DOCTORS) {
        expect(dict.doctors[d.slug]?.specializations.length, d.slug).toBe(d.specializations.length);
      }
      expect(dict.faqs.length).toBe(en.faqs.length);
      expect(dict.gallery.items.length).toBe(en.gallery.items.length);
    }
  });

  it("falls back to English for an unknown saved language", () => {
    expect(parseLocale("fr")).toBe("en");
    expect(parseLocale(undefined)).toBe("en");
    expect(parseLocale("te")).toBe("te");
  });
});
