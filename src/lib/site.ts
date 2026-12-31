export const SITE = {
  name: "City Dental Clinic",
  legalName: "City Dental Clinic",
  tagline: "City Dental Clinic, Hanamkonda",
  address:
    "Shop No #1, KR & MS Reddy Complex, City Multispeciality Dental Hospital, near Vijaya Theater Road, Chowrastha, Hanamkonda, Warangal, Telangana 506001",
  city: "Hanamkonda, Warangal",
  callNow: "+919030493936",
  callNowDisplay: "+91 90304 93936",
  phones: [
    { label: "Emergency / Call Now", value: "+919849567318", display: "+91 98495 67318" },
    { label: "Reception", value: "+919030493936", display: "+91 90304 93936" },
    { label: "Appointments", value: "+919030493936", display: "+91 90304 93936" },
  ],
  hours: [
    { day: "Monday – Saturday", value: "11:00 AM – 2:00 PM, 5:30 PM – 9:00 PM" },
    { day: "Sunday", value: "Closed" },
  ],
  whatsapp: "919030493936",
  whatsappNumber: "917207687844",
  whatsappLink:
    "https://wa.me/917207687844?text=Hi%2C%20I%20would%20like%20to%20book%20an%20appointment%20(from%20website)",
  mapEmbed:
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3794.442301080182!2d79.56734777508758!3d18.004665684730192!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a334582e9f89bc7%3A0x8d173120ba11937a!2sCity%20Dental%20Clinic!5e0!3m2!1sen!2sin!4v1798695674157!5m2!1sen!2sin",
  socials: {
    facebook: "https://facebook.com/",
    instagram: "https://instagram.com/",
    google: "https://www.google.com/maps?q=Shop+No+%231,+KR+%26+MS+Reddy+Complex,+City+Dental+Clinic,+near+Vijaya+Theater+Road,+Chowrastha,+Hanamkonda,+Warangal,+Telangana+506001",
  },
} as const;

export const DOCTORS = [
  {
    slug: "manoranjan-reddy",
    name: "Dr. P. Manoranjan Reddy",
    qualifications: "MDS (Endodontics), BDS",
    focus: "",
    bio:
      "",
    specializations: [],
    memberships: ["Indian Dental Association"],
  },
  {
    slug: "srujana-kota",
    name: "Dr. Srujana Kota",
    qualifications: "BDS, FAGE (Manipal)",
    focus: "",
    bio:
      "",
    specializations: [],
    memberships: ["Indian Dental Association"],
  },
] as const;

export const SERVICES = [
  {
    slug: "general-dentistry",
    title: "General Dentistry",
    icon: "Stethoscope",
    summary: "Check-ups, cleaning, fillings, extractions and gum care.",
    features: [
      "Dental examinations",
      "Professional teeth cleaning",
      "Composite & amalgam fillings",
      "Tooth extractions",
      "Gum disease treatment",
      "Digital dental X-rays",
    ],
  },
  {
    slug: "cosmetic-dentistry",
    title: "Cosmetic Dentistry",
    icon: "Sparkles",
    summary: "Veneers, dental bonding and tooth reshaping.",
    features: [
      "Porcelain veneers",
      "Dental bonding",
      "Cosmetic dentistry",
      "Tooth reshaping",
      "Gum contouring",
      "Composite restorations",
    ],
  },
  {
    slug: "root-canal",
    title: "Root Canal Treatment",
    icon: "Activity",
    summary: "Root canal treatment.",
    features: [
      "Root canal treatment",
      "Multi-rooted tooth treatment",
      "Re-root canal treatment",
      "Post & core restoration",
      "Apicoectomy",
      "Pain management",
    ],
  },
  {
    slug: "dental-implants",
    title: "Dental Implants",
    icon: "Bone",
    summary: "Dental implant procedures.",
    features: [
      "Single tooth implants",
      "Multiple tooth implants",
      "Full mouth rehabilitation",
      "Implant-supported dentures",
      "Bone grafting",
      "Sinus lift procedures",
    ],
  },
  {
    slug: "orthodontics",
    title: "Orthodontics",
    icon: "Smile",
    summary: "Metal braces, ceramic braces and clear aligners.",
    features: [
      "Traditional metal braces",
      "Ceramic braces",
      "Clear aligners",
      "Retainers",
      "Space maintainers",
      "Bite correction",
    ],
  },
  {
    slug: "pediatric",
    title: "Pediatric Dentistry",
    icon: "Baby",
    summary: "Pediatric dentistry.",
    features: [
      "First dental visit guidance",
      "Preventive care for children",
      "Fluoride treatments",
      "Dental sealants",
      "Space maintainers",
      "Habit counselling",
    ],
  },
  {
    slug: "teeth-whitening",
    title: "Teeth Whitening",
    icon: "Sun",
    summary: "Teeth whitening.",
    features: [
      "In-office power whitening",
      "Take-home whitening kits",
      "Laser teeth whitening",
      "Stain removal",
      "Shade matching",
      "Sensitivity management",
    ],
  },
  {
    slug: "preventive",
    title: "Preventive Care",
    icon: "Shield",
    summary: "Dental check-ups and oral hygiene guidance.",
    features: [
      "Regular check-ups",
      "Professional cleaning",
      "Oral hygiene education",
      "Diet counselling",
      "Custom mouthguards",
      "Night guards for bruxism",
    ],
  },
] as const;

export const TIME_SLOTS = [
  "11:00 AM", "11:30 AM", "12:00 PM", "12:30 PM", "01:00 PM", "01:30 PM",
  "05:30 PM", "06:00 PM", "06:30 PM", "07:00 PM", "07:30 PM", "08:00 PM", "08:30 PM",
];

export const FAQS = [
  {
    q: "What are your working hours?",
    a: "We are open Monday to Saturday, 11:00 AM to 2:00 PM and 5:30 PM to 9:00 PM. The clinic is closed on Sundays.",
  },
  {
    q: "Do I need an appointment or can I walk in?",
    a: "We recommend booking an appointment so we can dedicate the right time to you, but walk-ins are welcome during working hours.",
  },
  {
    q: "Is the clinic child-friendly?",
    a: "Pediatric dentistry is available.",
  },
];
