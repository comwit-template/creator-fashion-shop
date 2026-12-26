import Link from "next/link";
import { shopInfo } from "@/lib/shop-info";
import { sampleShop } from "@/lib/shop-mode";

/** 가게 정보. 내용은 `src/lib/shop-info.ts` 에서 고친다. */
export function ShopFooter() {
  return (
    <footer className="shop-footer">
      <strong>{shopInfo.name}</strong>
      <nav aria-label="하단 메뉴">
        <Link href="/looks">날짜별 코디</Link>
        <Link href="/products">옷</Link>
        <Link href="/vote">다음 옷 투표</Link>
        <Link href="/about">소개</Link>
        <Link href="/account/orders">주문 조회</Link>
      </nav>
      {!sampleShop && (
        <p>
          {shopInfo.company} · 대표 {shopInfo.owner} · 사업자등록번호{" "}
          {shopInfo.businessNumber} · 통신판매업 {shopInfo.mailOrderNumber}
          <br />
          {[shopInfo.address, shopInfo.hours, shopInfo.phone, shopInfo.email]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
    </footer>
  );
}
