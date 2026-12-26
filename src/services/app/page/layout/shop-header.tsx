"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMobile } from "@comwit/ui";
import { shopInfo } from "@/lib/shop-info";
import { useHydrated } from "@/lib/use-hydrated";
import { useCart } from "@/services/app/state/cart";
import { useUser } from "@/services/app/state/user";

// Non-tab desktop routes have no mobile back bar. Keep their navigation in the group.
export function DesktopShopNavigation() {
  const { isMobile, detected } = useMobile();
  return detected && !isMobile ? <StoreNavigation showMenu /> : null;
}

export function ShopHeader() {
  const { isMobile } = useMobile();
  return <StoreNavigation showMenu={!isMobile} />;
}

export const MENU = [
  ["/looks", "날짜별 코디"],
  ["/products", "옷"],
  ["/vote", "다음 옷 투표"],
  ["/about", "소개"],
] as const;

/** 넓은 홈에서는 거울이 선 방의 벽 위에 얹힌다. */
function StoreNavigation({ showMenu }: { showMenu: boolean }) {
  const path = usePathname();
  const home = path === "/";
  return (
    <header className="shop-header" data-home={home || undefined}>
      <Link href="/" className="shop-wordmark">
        {shopInfo.name}
      </Link>
      {showMenu ? (
        <nav aria-label="쇼핑 메뉴">
          {MENU.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
      ) : null}
      <div className="sm-header-end">
        {showMenu ? (
          <>
            <CartLink />
            <Link href="/account">내 계정</Link>
          </>
        ) : (
          <>
            <Link href="/about">소개</Link>
            <Link href="/account">내 계정</Link>
          </>
        )}
      </div>
    </header>
  );
}

function CartLink() {
  const me = useUser((s) => s.me?.data);
  const cart = useCart((s) => (me ? s.cart.load(me.id) : s.cart)?.data);
  const hydrated = useHydrated();
  const count = hydrated
    ? (cart?.items?.reduce((sum, line) => sum + line.quantity, 0) ?? 0)
    : 0;
  return (
    <Link href="/cart">
      장바구니{count > 0 && <b aria-label={`${count}개`}>{count}</b>}
    </Link>
  );
}
