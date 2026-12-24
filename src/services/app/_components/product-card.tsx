"use client";

import Link from "next/link";
import {
  imagesAt,
  momentLabel,
  pollAt,
  saleAt,
  saleLabel,
  skusAt,
  type ProductView,
} from "@/lib/commerce";
import { Skeleton } from "@/lib/components/ui/skeleton";
import { useNow } from "./use-now";

/** 상품 카드(목록·홈 공용). 협찬받은 상품, 예약 판매, 투표하는 옷만 아래에 한 줄이 더 붙는다. */
export function ProductCard({ product }: { product: ProductView }) {
  const now = useNow(product.asOf);
  const [image] = imagesAt(product, now);
  const { state, poll } = pollAt(product, now);
  const sale = saleAt(product.rounds, now);
  const voting = state === "voting";
  const label = voting
    ? `투표 중 · ${momentLabel(poll.closesAt, now)} 마감`
    : saleLabel(sale, now);
  const soldOut =
    !product.rounds.length &&
    skusAt(product, now).every((sku) => sku.available < 1);
  return (
    <Link
      href={voting ? "/vote" : `/products/${product.id}`}
      className="sm-card"
      data-state={sale.state}
    >
      <span className="sm-card-photo">
        {image ? (
          <img
            src={image.thumb ?? image.url}
            width={image.width}
            height={image.height}
            alt=""
            loading="lazy"
            decoding="async"
          />
        ) : null}
      </span>
      <span className="sm-card-name">{product.name}</span>
      <span className="sm-card-price">
        {product.priceLabel}
        {soldOut && " · 품절"}
        {product.detail.sponsor && <em>협찬</em>}
      </span>
      {label && <span className="sm-card-when">{label}</span>}
    </Link>
  );
}

/** ProductCard 와 같은 자리·크기의 뼈대. 목록·홈 Suspense fallback 이 쓴다. */
export function ProductCardBones() {
  return (
    <div aria-hidden>
      <Skeleton className="aspect-[4/5] w-full" />
      <Skeleton className="mt-4 h-5 w-3/4" />
      <Skeleton className="mt-2 h-5 w-20" />
    </div>
  );
}
