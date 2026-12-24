import type { StorefrontAPI } from "@/services/app/api/storefront";
import { byDay, productLink } from "@/lib/storefront";
import { onSale } from "../commerce";
import type { MockData } from "../data";
import { mockApi } from "../runtime";

const active = (db: MockData, ids: string[]) =>
  ids.flatMap((id) =>
    db.products.filter(
      (product) => product.id === id && product.status === "active",
    ),
  );
export const storefront = {
  find: mockApi<StorefrontAPI["find"]>((db) => ({
    name: db.settings.name,
    creator: db.storefront.creator ?? null,
    latest: onSale(db, "ready"),
    preorders: onSale(db, "preorder"),
    asOf: Date.now(),
    banners: byDay(
      db.storefront.banners.filter((banner) => banner.enabled),
    ).map(({ productIds = [], ...banner }) => ({
      ...banner,
      products: active(db, productIds).map(productLink),
    })),
    categories: db.categories,
    collections: db.storefront.collections
      .map((section) => ({
        title: section.title,
        image: section.image,
        products: active(db, section.productIds),
      }))
      .filter((section) => section.products.length > 0),
  })),
} satisfies StorefrontAPI;
