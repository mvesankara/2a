export const ASSOCIATION_LOCATIONS = [
  { city: "Lyon", country: "France" },
  { city: "Libreville", country: "Gabon" },
];

export const CONTACT_EMAIL = "contact@acteurs-avenir.org";
export const CONTACT_PHONE = "+241 00 00 00 00";

export const SOCIAL_LINKS = [
  { name: "LinkedIn", href: "https://linkedin.com" },
  { name: "YouTube", href: "https://youtube.com" },
  { name: "Instagram", href: "https://instagram.com" },
  { name: "Facebook", href: "https://facebook.com" },
  { name: "X", href: "https://x.com" },
] as const;

export type SocialNetwork = (typeof SOCIAL_LINKS)[number]["name"];
