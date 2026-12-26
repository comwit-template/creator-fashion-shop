"use client";
import { Suspense } from "react";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { EmptyState } from "@/lib/components/ui/empty-state";
import { lookDay } from "@/services/app/_components/look-day";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import { WornList } from "@/services/app/_components/worn-list";
import { useCatalog } from "@/services/app/state/catalog";

/** 날짜별 옷. 거울 사진 아래에 그날 입은 상품이 이어진다. 관리자 연결 설정의 "날짜별 옷"에서 고친다. */
export default function Looks() {
  return (
    <AppScreen>
      <main className="shop-section sm-looks">
        <h1 className="shop-page-title">날짜별 코디</h1>
        <Suspense fallback={<div className="shop-loading" role="status" />}>
          <Days />
        </Suspense>
      </main>
      <ShopFooter />
    </AppScreen>
  );
}
function Days() {
  const looks = useCatalog((s) => s.home.suspend()).data?.banners ?? [];
  if (!looks.length) return <EmptyState title="아직 올린 사진이 없어요." />;
  return (
    <ol>
      {looks.map(({ day, image, phoneImage, alt, text, products }, index) => {
        const photo = phoneImage ?? image;
        const label = lookDay(day);
        return (
          <li key={image.url} id={day}>
            <div className="sm-look-photo">
              <img
                src={photo.url}
                width={photo.width}
                height={photo.height}
                alt={alt}
                loading={index < 3 ? "eager" : "lazy"}
              />
              {label && (
                <time dateTime={day}>
                  <b>{label.date}</b>
                  <span className="sm-type" aria-hidden="true">
                    {label.month}.
                  </span>
                  <span className="sr-only">{label.label}</span>
                </time>
              )}
            </div>
            {text && <p>{text}</p>}
            <WornList products={products} />
          </li>
        );
      })}
    </ol>
  );
}
