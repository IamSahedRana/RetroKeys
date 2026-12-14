export const SITE = {
  name: "RetroKeys",
  productName: "Retro Audio recorder",
  offerLabel: "From 375 Tk",
  supportEmail: "retrokey@outlook.com",
  supportHours: "Monday to Friday ( 9 AM - 6 PM )",
  currency: "BDT",
  locale: "en-BD",
} as const;

export type SiteConfig = typeof SITE;
