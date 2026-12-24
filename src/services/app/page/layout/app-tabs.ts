import { CalendarDays, House, Shirt, ShoppingBag, Vote } from "lucide-react";
import type { AppTab } from "@/lib/components/ui/tab-bar";

/**
 * The single tab definition, passed to <AppShell tabs={APP_TABS}> in layout/client.tsx.
 * Array order controls tab order and transition direction; do not duplicate this list.
 * Each tab corresponds to a page.tsx under src/app/(app)/(top-level)/.
 */
export const APP_TABS: readonly AppTab[] = [
  { href: "/", label: "홈", icon: House },
  { href: "/looks", label: "날짜별", icon: CalendarDays },
  { href: "/products", label: "옷", icon: Shirt },
  { href: "/vote", label: "투표", icon: Vote },
  { href: "/cart", label: "장바구니", icon: ShoppingBag },
];

/** Tab hrefs in order, for custom rules: appTransitions(APP_TAB_PATHS, { transitions }). */
export const APP_TAB_PATHS: readonly string[] = APP_TABS.map((tab) => tab.href);
