import { SERVICES, SITE } from "@/lib/site";

/** The one production address: canonical links, og:url, the share image and the sitemap all start here. */
export const SITE_URL = "https://citydentalclinichnk.com";

/** Treatment room photo (no people), cropped to 1200x630 in public/. */
export const SHARE_IMAGE = `${SITE_URL}/og-clinic.jpg`;
const SHARE_IMAGE_ALT = "Treatment room at City Dental Clinic, Hanamkonda";

export const TELUGU_NAME = "సిటీ దంత వైద్యశాల";

/** canonical + og:url + share image for one public page. */
export function shareHead(path: string) {
  const url = `${SITE_URL}${path}`;
  return {
    meta: [
      { property: "og:url", content: url },
      { property: "og:image", content: SHARE_IMAGE },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: SHARE_IMAGE_ALT },
      { name: "twitter:image", content: SHARE_IMAGE },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

/** Full head for a public page: title, description, Open Graph, Twitter, canonical. */
export function pageHead(path: string, title: string, description: string) {
  const share = shareHead(path);
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...share.meta,
    ],
    links: share.links,
  };
}

/**
 * schema.org "Dentist" for the home page. Facts only: no ratings, reviews,
 * price range or coordinates. Hours mirror SITE.hours (Mon-Sat, two sessions).
 */
export function dentistSchema() {
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return {
    "@context": "https://schema.org",
    "@type": "Dentist",
    "@id": `${SITE_URL}/#clinic`,
    name: SITE.name,
    alternateName: TELUGU_NAME,
    url: `${SITE_URL}/`,
    image: SHARE_IMAGE,
    telephone: SITE.callNow,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Shop No #1, KR & MS Reddy Complex, City Multispeciality Dental Hospital, near Vijaya Theater Road, Chowrastha, Hanamkonda, Warangal, Telangana 506001",
      addressLocality: "Hanamkonda",
      addressRegion: "Telangana",
      postalCode: "506001",
      addressCountry: "IN",
    },
    openingHoursSpecification: [
      { "@type": "OpeningHoursSpecification", dayOfWeek: days, opens: "11:00", closes: "14:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: days, opens: "17:30", closes: "21:00" },
    ],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Dental services",
      itemListElement: SERVICES.map((s) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: s.title },
      })),
    },
  };
}
