import {
  BarChart3, Bell, CalendarDays, Clock, Coins, FolderKanban, Handshake, Heart, KeyRound, Laptop,
  Layers, Lightbulb, Mail, MapPin, MonitorSmartphone, Receipt, Rocket, ShieldCheck, UserPlus, Users,
  UsersRound, type LucideIcon,
} from "lucide-react";
import type { FaqCategory, FaqIcon } from "@/lib/faq";

export const FAQ_ICONS: Record<FaqIcon, LucideIcon> = {
  users: UsersRound, "user-plus": UserPlus, coins: Coins, rocket: Rocket, heart: Heart, calendar: CalendarDays,
  laptop: Laptop, handshake: Handshake, mail: Mail, folder: FolderKanban, shield: ShieldCheck, bell: Bell,
  key: KeyRound, clock: Clock, receipt: Receipt, map: MapPin, lightbulb: Lightbulb, chart: BarChart3,
};

export const CATEGORY_ICONS: Record<FaqCategory | "all", LucideIcon> = {
  all: Layers,
  adhesion: Users,
  participation: Handshake,
  cotisations: Mail,
  projets: FolderKanban,
  evenements: CalendarDays,
  plateforme: MonitorSmartphone,
};
