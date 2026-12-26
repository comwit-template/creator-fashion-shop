"use client";
import Link from "next/link";
import { ArrowRightIcon } from "@comwit/ui/icons";
import type { ProductView } from "@/lib/commerce";
import type { StorefrontView } from "@/lib/storefront";
import { ProductCard } from "@/services/app/_components/product-card";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import { useNow } from "@/services/app/_components/use-now";
import { VotePanel } from "@/services/app/_components/vote-panel";
import { useCatalog } from "@/services/app/state/catalog";
import { Making, pollsOf } from "../vote";
import { Mirror } from "./mirror";

/** 거울에서 바로 넘겨 볼 날짜 수. 더 지난 날은 날짜별 옷 화면에 있다. */
const DAYS = 6;

export function HomeContent() {
  const home = useCatalog((s) => s.home.suspend()).data;
  const now = useNow(home?.asOf ?? 0);
  if (!home) return null;
  // 관리자가 진열을 만들지 않았으면 바로 보내는 상품을 최근에 올린 순서로 놓는다.
  const [first, ...rest] = home.collections.length
    ? home.collections
    : [{ title: "새로 올린 옷", products: home.latest }];
  const polls = pollsOf(home.preorders, now);
  return (
    <main className="shop-home">
      <Mirror looks={home.banners.slice(0, DAYS)} />
      {first.products.length > 0 && (
        <Shelf section={first} categories={home.categories} />
      )}
      {polls.slice(0, 1).map((product) => (
        <VotePanel key={product.id} product={product} now={now} />
      ))}
      <Making
        title="예약 주문과 제작 일정"
        now={now}
        products={home.preorders
          .filter((item) => !polls.includes(item))
          .slice(0, 2)}
      />
      {rest.map((section, index) => (
        <Shelf key={section.title + index} section={section} />
      ))}
      <ShopFooter />
    </main>
  );
}

function Shelf({
  section: { title, image, products },
  categories,
}: {
  section: {
    title: string;
    image?: ProductView["images"][number];
    products: ProductView[];
  };
  /** 거울 바로 아래의 첫 진열에만 카테고리를 함께 놓는다. */
  categories?: StorefrontView["categories"];
}) {
  return (
    <section className={categories ? "sm-shelf sm-first" : "sm-shelf"}>
      <div className="sm-heading">
        <h2>{title}</h2>
        {categories?.length ? (
          <nav className="shop-filters" aria-label="상품 카테고리">
            {categories.map(({ id, name }) => (
              <Link key={id} href={`/products?category=${id}`}>
                {name}
              </Link>
            ))}
          </nav>
        ) : null}
        <Link href="/products" className="sm-more">
          모두 보기 <ArrowRightIcon />
        </Link>
      </div>
      {image && (
        <img
          className="sm-shelf-photo"
          src={image.url}
          width={image.width}
          height={image.height}
          alt=""
          loading="lazy"
        />
      )}
      <ul className="shop-product-grid">
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
}
