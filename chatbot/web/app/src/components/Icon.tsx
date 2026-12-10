// Icônes Phosphor (MIT), importées une à une pour ne charger que celles-ci. Regular, Bold pour l'état actif.
import {
  Buildings,
  ChartBar,
  ListChecks,
  Money,
  Package,
  Receipt,
  ShoppingCart,
  TrendUp,
  ChatCircle,
  type Icon as PhIcon,
} from "@phosphor-icons/react";

const MAP: Record<string, PhIcon> = {
  package: Package,
  "shopping-cart": ShoppingCart,
  "chart-bar": ChartBar,
  receipt: Receipt,
  money: Money,
  "trend-up": TrendUp,
  "list-checks": ListChecks,
  buildings: Buildings,
};

export function ShortcutIcon({ name, size = 18, className }: { name: string; size?: number; className?: string }) {
  const C = MAP[name] || ChatCircle;
  return <C size={size} className={className} aria-hidden />;
}

export const ACCENT: Record<string, { dot: string; tile: string; ink: string }> = {
  violet: { dot: "bg-accent", tile: "bg-accent/15", ink: "text-accent" },
  vert: { dot: "bg-done-bar", tile: "bg-done-bar/15", ink: "text-done" },
  orange: { dot: "bg-wait-bar", tile: "bg-wait-bar/15", ink: "text-wait" },
};
