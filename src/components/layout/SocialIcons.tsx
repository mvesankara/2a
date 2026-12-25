import { Facebook, Instagram, Linkedin, Youtube } from "lucide-react";
import type { SocialNetwork } from "@/lib/association";

function XLogo({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export const SOCIAL_STYLES: Record<SocialNetwork, { Icon: React.ElementType; bg: string }> = {
  LinkedIn: { Icon: Linkedin, bg: "bg-[#0A66C2]" },
  YouTube: { Icon: Youtube, bg: "bg-[#E62117]" },
  Instagram: { Icon: Instagram, bg: "bg-gradient-to-br from-[#F9A13B] via-[#E1306C] to-[#833AB4]" },
  Facebook: { Icon: Facebook, bg: "bg-[#1877F2]" },
  X: { Icon: XLogo, bg: "bg-black" },
};
