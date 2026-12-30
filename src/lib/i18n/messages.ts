/**
 * English messages the server can return to the public website.
 * Must match the server text exactly; tests/i18n.test.ts checks the booking ones.
 */
export const MSG = {
  blocked:
    "We couldn't complete this booking online. To change an existing appointment or book another, please message us on WhatsApp or call the clinic.",
  slotTaken: "Sorry, this slot was just booked by another patient — please choose a different time or doctor",
  rateLimit: "Too many attempts. Please try again later or call the clinic.",
  generic: "Something went wrong while booking. Please try again or call the clinic.",
  doctorUnavailable: "The doctor isn't available at that time. Please choose another time.",
  validDate: "Please choose a valid date.",
  clinicSlot: "Please choose one of the clinic's time slots.",
  futureDate: "Please choose a date and time in the future.",
  fullName: "Please enter the patient's full name.",
  chooseService: "Please choose a service.",
  validPhone: "Please enter a valid phone number.",
  chooseDoctor: "Please choose a doctor.",
} as const;
