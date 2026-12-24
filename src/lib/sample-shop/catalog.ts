import {
  compareSale,
  formatMoney,
  formatOptions,
  formatPriceRange,
  inSaleFilter,
  tallyOf,
  type CategoryView,
  type ProductView,
  type RoundView,
  type SaleFilter,
  type SkuOption,
} from "@/lib/commerce";
import type { ImageAsset } from "@/lib/image";
import { addDays, fromKst, kstDay } from "@/lib/kst";
import { shopInfo } from "@/lib/shop-info";
import { byDay, productLink, type StorefrontView } from "@/lib/storefront";
import type { CatalogAPI } from "@/services/app/api/catalog";
import type { StorefrontAPI } from "@/services/app/api/storefront";
import { read } from "./browser";
import {
  categories as groups,
  creator,
  detailNotice,
  items,
  looks,
  pictureSizes,
  sections,
  type SampleItem,
} from "./items";

const STOCK = 20;
const OPENS = "10:00";
const CLOSES = "23:59";
const address = (file: string) => `/sample/${file}`;
function picture(file: string): ImageAsset {
  const [width, height] = pictureSizes[file] ?? [960, 1200];
  return { url: address(file), width, height };
}

const categories: CategoryView[] = groups.map(({ id, name, image }) => ({
  id,
  slug: id,
  name,
  image: picture(image),
}));

/** 옵션마다 값을 모두 곱한다. 옵션이 없으면 빈 조합 하나다. */
const combine = (options: SampleItem["options"] = []) =>
  options.reduce<SkuOption[][]>(
    (rows, { name, values }) =>
      rows.flatMap((row) => values.map((value) => [...row, { name, value }])),
    [[]],
  );

/** 견본 일정을 `now` 가 속한 한국 날짜에 맞춰 실제 날짜로 바꾼다. */
function roundsAt(item: SampleItem, now: number): RoundView[] {
  const today = kstDay(new Date(now));
  return (item.rounds ?? [])
    .map((round, index) => {
      const [opens, closes, cuts, sews, ships] =
        "at" in round
          ? round.at
          : ([
              `${addDays(today, round.days[0])} ${OPENS}`,
              `${addDays(today, round.days[1])} ${CLOSES}`,
              addDays(today, round.days[2]),
              addDays(today, round.days[3]),
              addDays(today, round.days[4]),
            ] as const);
      const instant = (value: string) => {
        const [day, clock] = value.split(" ");
        return fromKst(day, clock).toISOString();
      };
      return {
        id: `${item.id}-round-${index + 1}`,
        opensAt: instant(opens),
        closesAt: instant(closes),
        cutsOn: cuts,
        sewsOn: sews,
        shipsOn: ships,
        step: round.step ?? null,
        note: round.note ?? "",
        customerLimit: round.limit ?? null,
        totalLimit: round.total ?? null,
        soldOut: false,
      };
    })
    .toSorted((a, b) => a.opensAt.localeCompare(b.opensAt));
}

/** 투표 마감 시각을 `now` 가 속한 한국 날짜에 맞춰 실제 시각으로 바꾼다. */
function pollAt({ poll }: SampleItem, now: number) {
  if (!poll) return null;
  const { closes, choices, title, text } = poll;
  const [day, clock] =
    typeof closes === "string"
      ? closes.split(" ")
      : [addDays(kstDay(new Date(now)), closes), CLOSES];
  return {
    title,
    text,
    closesAt: fromKst(day, clock).toISOString(),
    choices: choices.map(({ image, ...choice }) => ({
      ...choice,
      image: picture(image),
    })),
  };
}
/** 견본 표는 0에서 시작하고, 이 브라우저에서 넣은 한 표만 센다. */
export const VOTES = "sample-shop:votes";
const myVote = (id: string) => {
  const choice = read<Record<string, string>>(VOTES, {})[id];
  return choice ? [{ choice, at: 1 }] : [];
};

function productsAt(now: number): ProductView[] {
  return items.map((item) => {
    const poll = pollAt(item, now);
    const skus = combine(item.options).map((options, index) => {
      const key = options.map((option) => option.value).join("/");
      // DB 도 코드 순서로 보여 주므로 자리를 맞춰 둔다.
      const code = `${item.id}-${String(index + 1).padStart(2, "0")}`;
      const available = item.soldOut?.includes(key) ? 0 : STOCK;
      const price =
        item.price +
        options.reduce(
          (sum, option) => sum + (item.extra?.[option.value] ?? 0),
          0,
        );
      return {
        id: code,
        code,
        options,
        optionLabel: formatOptions(options),
        price,
        priceLabel: formatMoney(price),
        onHand: available,
        reserved: 0,
        available,
        active: true,
      };
    });
    return {
      id: item.id,
      slug: item.id,
      name: item.name,
      description: item.description,
      categoryId: item.category,
      status: "active",
      statusLabel: "판매 중",
      images: item.images.map(picture),
      votes: poll && tallyOf(poll, myVote(item.id)),
      detail: {
        sponsor: item.sponsor ?? "",
        ...(poll ? { poll } : {}),
        memo: {
          title: item.memo?.title ?? "",
          text: item.memo?.text ?? "",
          ...(item.memo?.image ? { image: picture(item.memo.image) } : {}),
        },
        scenes: (item.scenes ?? []).map((scene) => ({
          ...scene,
          image: picture(scene.image),
        })),
        swatches: (item.swatches ?? []).map(({ image, ...swatch }) => ({
          ...swatch,
          ...(image ? { image: address(image) } : {}),
        })),
        facts: (item.facts ?? []).map(([name, value]) => ({ name, value })),
        table: item.table ?? { title: "", columns: [], rows: [] },
        notice: detailNotice,
      },
      skus,
      rounds: roundsAt(item, now),
      asOf: now,
      priceLabel: formatPriceRange(skus.map((sku) => sku.price)),
      createdLabel: "",
    };
  });
}

const onSale = (products: ProductView[], sale: SaleFilter, now: number) =>
  products
    .filter((product) => inSaleFilter(product.rounds, sale))
    .toSorted((a, b) => compareSale(a.rounds, b.rounds, now));

function homeAt(now: number): StorefrontView {
  const products = productsAt(now);
  return {
    name: shopInfo.name,
    categories,
    banners: byDay(
      looks.map(({ ago, image, phone, alt, text, items }) => ({
        image: picture(image),
        phoneImage: picture(phone),
        alt,
        text,
        day:
          typeof ago === "string" ? ago : addDays(kstDay(new Date(now)), -ago),
        href: "/looks",
        enabled: true,
        products: items.flatMap((id) =>
          products.filter((product) => product.id === id).map(productLink),
        ),
      })),
    ),
    collections: sections.map(({ title, image, items }) => ({
      title,
      ...(image ? { image: picture(image) } : {}),
      products: items.flatMap(
        (id) => products.find((product) => product.id === id) ?? [],
      ),
    })),
    creator: {
      name: creator.name,
      headline: creator.headline,
      text: creator.text,
      links: creator.links,
      image: picture(creator.image),
      phoneImage: picture(creator.phone),
      second: picture(creator.second),
    },
    latest: onSale(products, "ready", now).slice(0, 12),
    preorders: onSale(products, "preorder", now).slice(0, 12),
    asOf: now,
  };
}

/**
 * 화면, 테스트, 스토리, `pnpm seed:catalog` 가 함께 쓰는 견본 내용.
 * 예약 일정이 오늘을 기준으로 움직이므로 읽을 때마다 새로 만든다. 모듈에 담아 두면 서버가 켜진 날에 멈춘다.
 */
export const sampleData = {
  categories,
  get products() {
    return productsAt(Date.now());
  },
  get home() {
    return homeAt(Date.now());
  },
};

export const sampleStorefront: StorefrontAPI = {
  find: async () => structuredClone(sampleData.home),
};

const compact = (text: string) =>
  text.normalize("NFC").replaceAll(/\s/g, "").toLowerCase();

export const sampleCatalog: CatalogAPI = {
  find: async (id) =>
    sampleData.products.find((product) => product.id === id) ?? null,
  categories: async () => structuredClone(categories),
  async findAll(filter, { page, limit }) {
    const search = compact(filter.search);
    const now = Date.now();
    const all = productsAt(now);
    const found = (filter.sale ? onSale(all, filter.sale, now) : all).filter(
      (product) =>
        (!filter.categoryId || product.categoryId === filter.categoryId) &&
        compact(product.name).includes(search),
    );
    return {
      items: found.slice((page - 1) * limit, page * limit),
      page,
      limit,
      total: found.length,
      totalPages: Math.ceil(found.length / limit),
    };
  },
};
