// Icônes Phosphor (MIT), style Regular, importées une à une. Jamais colorées, sauf la coche de succès.
import {
  Buildings,
  ChartBar,
  ChatCircle,
  ListChecks,
  Money,
  Package,
  Receipt,
  ShoppingCart,
  TrendUp,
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

export function NamedIcon({ name, size = 15, className }: { name: string; size?: number; className?: string }) {
  const C = MAP[name] || ChatCircle;
  return <C size={size} className={className} aria-hidden />;
}
