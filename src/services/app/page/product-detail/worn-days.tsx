"use client";
import Link from "next/link";
import { lookDay } from "@/services/app/_components/look-day";
import { useCatalog } from "@/services/app/state/catalog";

/** 이 상품을 입은 날. 날짜별 옷에서 이 상품을 이어 둔 사진이 나온다. */
export function WornDays({ productId }: { productId: string }) {
  const looks = (
    useCatalog((s) => s.home.suspend()).data?.banners ?? []
  ).filter(({ products }) => products.some(({ id }) => id === productId));
  if (!looks.length) return null;
  return (
    <section className="sm-worn-days">
      <h2>이 옷을 입은 날</h2>
      <ul>
        {looks.slice(0, 4).map(({ image, phoneImage, day }) => {
          const photo = phoneImage ?? image;
          const label = lookDay(day);
          return (
            <li key={image.url}>
              <Link href={day ? `/looks#${day}` : "/looks"}>
                <img
                  src={photo.url}
                  width={photo.width}
                  height={photo.height}
                  alt=""
                  loading="lazy"
                />
                <span>{label?.label ?? "날짜별 코디 보기"}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
