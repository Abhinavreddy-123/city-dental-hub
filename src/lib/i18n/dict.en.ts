import { DOCTORS, FAQS, SERVICES } from "@/lib/site";

export type ServiceText = { title: string; summary: string; features: string[] };
export type DoctorText = {
  name: string;
  qualifications: string;
  focus: string;
  bio: string;
  specializations: string[];
  memberships: string[];
};

export const en = {
  nav: {
    home: "Home",
    about: "About",
    services: "Services",

    gallery: "Gallery",
    faq: "FAQ",
    contact: "Contact",
  },
  common: {
    book: "Book Appointment",
    bookWhatsApp: "Book on WhatsApp",
    callNow: "Call Now",
    callAria: "Call {phone}",
    chatWhatsApp: "Chat with us on WhatsApp",
    whatsappAria: "Chat with City Dental Clinic on WhatsApp",
    language: "Language",
    toggleMenu: "Toggle menu",
    monSat: "Mon – Sat",
    hoursValue: "11 AM – 2 PM, 5:30 PM – 9 PM",
    sunday: "Sunday",
    closed: "Closed",
    patient: "Patient",
    hanamkonda: "Hanamkonda",
    somethingWrong: "Something went wrong",

  },
  header: {
    tagline: "Hanamkonda, Warangal",
  },
  footer: {
    blurb: "City Dental Clinic, Hanamkonda.",
    quickLinks: "Quick links",

    reachUs: "Reach us",
    address:
      "Shop No #1, KR & MS Reddy Complex, City Multispeciality Dental Hospital, near Vijaya Theater Road, Chowrastha, Hanamkonda, Warangal, Telangana 506001",
    help: "Help",
    privacy: "Privacy Policy",
    terms: "Terms of Service",
    rights: "City Dental Clinic. All rights reserved.",
  },
  home: {
    eyebrow: "City Dental Clinic, Hanamkonda",
    titleLine1: "City Dental Clinic,",
    titleLine2: "Hanamkonda",
    intro:
      "City Dental Clinic, Hanamkonda, Warangal. Dental services include general dentistry, root canal treatment, implants, orthodontics, pediatric and cosmetic dentistry.",

    hoursLine: "Mon–Sat 11AM–2PM, 5:30PM–9PM · Sunday closed",
    heroAlt: "Dentist with patient",


    doctorsEyebrow: "Meet Our Doctors",
    doctorsTitle: "Our doctors",
    doctorsDesc:
      "Both our doctors are members of the Indian Dental Association.",
    servicesEyebrow: "Our Services",
    servicesTitle: "Dental services",
    servicesDesc: "Services include cleaning and full-mouth rehabilitation.",
    viewAllServices: "View all services",


    ctaEyebrow: "Appointments",
    ctaTitle: "Appointment information",
    ctaDesc: "Appointment requests are confirmed by phone.",
  },
  about: {
    badge: "Our story",
    title: {
  "pre": "About ",
  "accent": "City Dental Clinic, Hanamkonda",
  "post": ""
},
    intro:
      "City Dental Clinic is in Hanamkonda, Warangal.",



    teamEyebrow: "The team",
    teamTitle: "Our doctors",
    teamDesc: "",



  },
  services: {
    badge: "Services",
    title: {
  "pre": "Dental services — ",
  "accent": "City Dental Clinic, Hanamkonda",
  "post": ""
},
    intro:
      "Preventive, restorative and cosmetic dental services.",

    bookVisit: "Book your visit",
  },

  gallery: {
    badge: "Gallery",
    title: {
  "pre": "Gallery — ",
  "accent": "City Dental Clinic, Hanamkonda",
  "post": ""
},
    intro: "Photos of the clinic, treatment room and team.",
    items: [
  {
    "title": "Reception",
    "tag": "Clinic",
    "alt": "Clinic reception area"
  },
  {
    "title": "Treatment room",
    "tag": "Clinic",
    "alt": "Dental treatment room"
  },
  {
    "title": "Sterilisation area",
    "tag": "Sterilisation area",
    "alt": "Instrument processing area"
  },
  {
    "title": "Digital X-ray",
    "tag": "Equipment",
    "alt": "Digital dental X-ray and imaging equipment"
  },
  {
    "title": "Doctor-patient interaction",
    "tag": "Care",
    "alt": "Doctor consulting with patient"
  },
  {
    "title": "Our team",
    "tag": "People",
    "alt": "City Dental Clinic dental team"
  }
],
    visit: "Clinic location: Hanamkonda, Warangal.",
  },
  faq: {
    badge: "Help",
    title: {
  "pre": "FAQ — ",
  "accent": "City Dental Clinic, Hanamkonda",
  "post": ""
},
    note: { pre: "Please note: the clinic is ", accent: "closed on Sundays", post: "." },
  },
  contact: {
    badge: "Contact",
    title: {
  "pre": "Contact — ",
  "accent": "City Dental Clinic, Hanamkonda",
  "post": ""
},
    address: "Address",
    phone: "Phone",
    phoneLabels: ["Emergency / Call Now", "Reception", "Appointments"],
    hours: "Hours",
    mapTitle: "City Dental Clinic Location",
    formEyebrow: "Message us",
    formTitle: "Send a message",
    name: "Name",
    subject: "Subject",
    message: "Message",
    sending: "Sending…",
    send: "Send message",
    sent: "Message sent. We'll call you back soon.",
    preferChat: "Prefer to chat? Message us directly.",
  },
  book: {
    badge: "Appointments",
    title: {
  "pre": "Appointments — ",
  "accent": "City Dental Clinic, Hanamkonda",
  "post": ""
},
    intro: "Our team will call to confirm your appointment request.",
    fullName: "Full name",
    phone: "Phone number",
    service: "Service",
    selectService: "Select a service",
    notSure: "Not Sure / General Consultation",
    emergency: "Emergency Care",
    preferredDoctor: "Preferred doctor",
    anyDoctor: "Any Available",
    date: "Date",
    closedSundays: "Closed Sundays",
    timeSlot: "Time slot",
    checking: "Checking availability…",
    chooseTime: "Choose a time",
    notAvailable: "Not available",
    greyedOut: "Greyed-out times are not available for {doctor} on this date.",
    notes: "Anything we should know? (optional)",
    booking: "Booking…",
    request: "Request appointment",
    sundayError: "We are closed on Sundays. Please pick another day.",
    received: "Appointment request received!",
    helpTitle: "Contact information",
    helpDesc: "Telephone: +91 90304 93936",
    clinicHours: "Clinic hours",
    doneTitle: "You're booked, {name}!",
    doneDesc: "Our team will call you shortly to confirm your appointment.",
    doctor: "Doctor",
    time: "Time",
    change: "Need to change something? Call us at",
    questions: "Questions? Chat with us on WhatsApp",
    openWhatsApp: "Open WhatsApp",
  },
  doctors: Object.fromEntries(
    DOCTORS.map((d) => [
      d.slug,
      {
        name: d.name,
        qualifications: d.qualifications,
        focus: d.focus,
        bio: d.bio,
        specializations: [...d.specializations],
        memberships: [...d.memberships],
      },
    ]),
  ) as Record<string, DoctorText>,
  servicesData: Object.fromEntries(
    SERVICES.map((s) => [s.slug, { title: s.title, summary: s.summary, features: [...s.features] }]),
  ) as Record<string, ServiceText>,
  faqs: FAQS.map((f) => ({ q: f.q, a: f.a })),
  /** Server replies arrive in English; other languages map the English text to a translation. */
  serverMessages: {} as Record<string, string>,
};

export type Dict = typeof en;
