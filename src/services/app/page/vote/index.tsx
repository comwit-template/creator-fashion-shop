"use client";
import Link from "next/link";
import { Suspense } from "react";
import { canBuy, pollAt, saleAt, type ProductView } from "@/lib/commerce";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { Button } from "@/lib/components/ui/button";
import { EmptyState } from "@/lib/components/ui/empty-state";
import { AlertButton } from "@/services/app/_components/alert-button";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import { Steps } from "@/services/app/_components/steps";
import { useNow } from "@/services/app/_components/use-now";
import { VotePanel } from "@/services/app/_components/vote-panel";
import { useCatalog } from "@/services/app/state/catalog";

/** 다음 옷 투표와 예약 주문, 제작 일정. */
export default function Vote() {
  return (
    <AppScreen>
      <main className="shop-home">
        <Suspense fallback={<div className="shop-loading" role="status" />}>
          <Board />
        </Suspense>
      </main>
      <ShopFooter />
    </AppScreen>
  );
}
function Board() {
  const home = useCatalog((s) => s.home.suspend()).data;
  const now = useNow(home?.asOf ?? 0);
  const products = home?.preorders ?? [];
  const polls = pollsOf(products, now);
  const making = products.filter((product) => !polls.includes(product));
  return (
    <>
      {polls.length ? (
        polls.map((product, index) => (
          <VotePanel
            key={product.id}
            product={product}
            now={now}
            heading={index ? "h2" : "h1"}
          />
        ))
      ) : (
        <div className="shop-section">
          <h1 className="shop-page-title">다음 옷 투표</h1>
          <EmptyState title="지금은 열려 있는 투표가 없어요." />
        </div>
      )}
      <Making products={making} now={now} title="예약 주문과 제작 일정" />
    </>
  );
}

/** 투표받는 옷이 먼저, 그다음은 뽑혀서 예약받는 옷이다. 예약까지 끝난 투표는 뺀다. */
export const pollsOf = (products: ProductView[], now: number) =>
  products
    .filter((product) => {
      const { state } = pollAt(product, now);
      return (
        state === "voting" ||
        (state === "decided" && saleAt(product.rounds, now).state !== "closed")
      );
    })
    .toSorted(
      (a, b) =>
        Number(pollAt(b, now).state === "voting") -
        Number(pollAt(a, now).state === "voting"),
    );

/** 예약 상품과 진행표. 홈과 투표 화면이 함께 쓴다. */
export function Making({
  products,
  now,
  title,
}: {
  products: ProductView[];
  now: number;
  title: string;
}) {
  if (!products.length) return null;
  return (
    <section className="shop-section sm-making">
      <h2>{title}</h2>
      <ul>
        {products.map((product) => {
          const sale = saleAt(product.rounds, now);
          const [image] = product.images;
          if (!sale.round) return null;
          return (
            <li key={product.id} className="sm-row">
              <Link href={`/products/${product.id}`}>
                {image && (
                  <img
                    src={image.thumb ?? image.url}
                    width={image.width}
                    height={image.height}
                    alt=""
                    loading="lazy"
                  />
                )}
                <span>
                  <b>{product.name}</b>
                  {product.priceLabel}
                </span>
              </Link>
              <Steps round={sale.round} now={now} />
              <div className="sm-row-action">
                {canBuy(sale) ? (
                  <Button asChild size="lg">
                    <Link href={`/products/${product.id}`}>예약 상품 보기</Link>
                  </Button>
                ) : (
                  <AlertButton product={product} />
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
