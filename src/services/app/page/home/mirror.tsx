"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@comwit/ui/icons";
import { Button } from "@/lib/components/ui/button";
import type { Look } from "@/lib/storefront";
import { lookDay } from "@/services/app/_components/look-day";
import { WornList } from "@/services/app/_components/worn-list";

/**
 * 홈 맨 위의 거울. 날짜를 넘기면 새 사진이 옆에서 닦이듯 덮는다. 같은 자리에서 찍은 사진이면 방은 그대로이고 옷만 바뀐다.
 * 사진, 날짜, 그날 입은 옷은 관리자 연결 설정의 "날짜별 옷"에서 고친다.
 */
export function Mirror({ looks }: { looks: Look[] }) {
  const [{ index, from }, setShown] = useState({ index: 0, from: -1 });
  const start = useRef<{ x: number; y: number } | null>(null);
  const look = looks[index] ?? looks[0];
  if (!look) return null;
  const day = lookDay(look.day);
  const show = (next: number) => {
    if (next >= 0 && next < looks.length && next !== index)
      setShown({ index: next, from: index });
  };
  return (
    <section className="sm-mirror" aria-label="날짜별 코디">
      <div
        className="sm-mirror-photo"
        data-back={from > index || undefined}
        onPointerDown={(event) => {
          start.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerUp={(event) => {
          const { x, y } = start.current ?? { x: 0, y: 0 };
          const moved = start.current ? event.clientX - x : 0;
          start.current = null;
          // 옆으로 민 것만 날짜를 넘긴다. 왼쪽으로 밀면 하루 전이다.
          if (
            Math.abs(moved) > 40 &&
            Math.abs(moved) > Math.abs(event.clientY - y)
          )
            show(index + (moved < 0 ? 1 : -1));
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
      >
        {looks.map(({ image, phoneImage, alt }, i) => (
          <picture
            key={image.url}
            data-on={i === index || undefined}
            data-from={i === from || undefined}
          >
            {phoneImage && (
              <source
                media="(max-width: 767px)"
                srcSet={phoneImage.url}
                width={phoneImage.width}
                height={phoneImage.height}
              />
            )}
            <img
              src={image.url}
              width={image.width}
              height={image.height}
              alt={i === index ? alt : ""}
              draggable={false}
              fetchPriority={i === 0 ? "high" : "low"}
            />
          </picture>
        ))}
      </div>
      <div className="sm-mirror-day" aria-live="polite">
        {day && (
          <>
            <time dateTime={look.day}>
              <b>{day.date}</b>
              <span className="sm-type" aria-hidden="true">
                {day.month}.
              </span>
              <span className="sr-only">{day.label}</span>
            </time>
          </>
        )}
        {look.text && <p>{look.text}</p>}
      </div>
      <nav className="sm-days" aria-label="날짜 넘기기">
        <Button
          variant="plain"
          size="none"
          aria-label="다음 날"
          disabled={index === 0}
          onClick={() => show(index - 1)}
        >
          <ChevronLeftIcon />
        </Button>
        {looks.map((item, i) => {
          const label = lookDay(item.day);
          return (
            <Button
              key={item.image.url}
              variant="plain"
              size="none"
              className="sm-type"
              aria-label={label?.label ?? `사진 ${i + 1}`}
              aria-current={i === index ? "date" : undefined}
              onClick={() => show(i)}
            >
              {label?.date ?? i + 1}
            </Button>
          );
        })}
        <Button
          variant="plain"
          size="none"
          aria-label="하루 전"
          disabled={index === looks.length - 1}
          onClick={() => show(index + 1)}
        >
          <ChevronRightIcon />
        </Button>
      </nav>
      <div className="sm-mirror-worn" key={index}>
        {look.products.length > 0 && (
          <h2>이날 입은 옷{look.text && <small>{look.text}</small>}</h2>
        )}
        <WornList products={look.products.slice(0, 3)} />
        <Link href="/looks" className="sm-more">
          날짜별 코디 전체 보기
        </Link>
      </div>
    </section>
  );
}
