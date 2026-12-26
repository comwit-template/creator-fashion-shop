import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import type { ProductView } from "@/lib/commerce";
import type { StorefrontView } from "@/lib/storefront";
import { sampleData } from "@/lib/sample-shop";

const state = vi.hoisted(() => ({ home: null as unknown }));
vi.mock("@/services/app/state/catalog", () => ({
  useCatalog: (select: (state: unknown) => unknown) =>
    select({ home: { suspend: () => ({ data: state.home }) } }),
}));
vi.mock("@/services/app/state/user", () => ({
  useUser: (select: (state: unknown) => unknown) =>
    select({ me: { data: null } }),
}));
vi.mock("@/services/app/state/votes", () => ({
  useVotes: (select: (state: unknown) => unknown) => select({}),
}));
import { ArtistPhoto } from "@/services/app/_components/artist-photo";
import { HomeContent } from "@/services/app/page/home/content";

const empty = (): StorefrontView => ({
  name: "Shop",
  banners: [],
  collections: [],
  categories: [],
  creator: null,
  latest: [],
  preorders: [],
  asOf: Date.now(),
});
const render = () => renderToStaticMarkup(createElement(HomeContent));
const names = (html: string, list: ProductView[]) =>
  list.map((product) => html.indexOf(`sm-card-name">${product.name}`));
beforeEach(() => {
  state.home = empty();
});

it("거울, 진열한 상품, 투표, 예약 진행표 순서로 이어지고 그날 입은 옷이 연결된다", () => {
  const { home } = sampleData;
  state.home = home;
  const html = render();
  const [first] = home.collections;
  const positions = names(html, first.products);
  expect(positions[0]).toBeGreaterThan(0);
  expect(positions).toEqual(positions.toSorted((a, b) => a - b));
  const [today] = home.banners;
  expect(html.indexOf(`alt="${today.alt}"`)).toBeGreaterThan(0);
  expect(html.indexOf(`alt="${today.alt}"`)).toBeLessThan(positions[0]);
  for (const { id } of today.products) {
    const link = html.indexOf(`href="/products/${id}"`);
    expect(link).toBeGreaterThan(0);
    expect(link).toBeLessThan(positions[0]);
  }
  const vote = html.indexOf("sm-vote-photo");
  expect(vote).toBeGreaterThan(positions.at(-1)!);
  expect(html.indexOf("sm-steps")).toBeGreaterThan(vote);
});

it("견본 표는 0에서 시작한다", () => {
  state.home = sampleData.home;
  const counts = [...render().matchAll(/<b>(\d+)표<\/b>/g)].map((m) => m[1]);
  expect(counts.length).toBeGreaterThan(1);
  expect(new Set(counts)).toEqual(new Set(["0"]));
});

it("협찬받은 옷은 거울과 진열에 모두 표시한다", () => {
  const { home } = sampleData;
  state.home = home;
  const gifted = [
    ...home.banners[0].products.filter(({ sponsored }) => sponsored),
    ...home.collections[0].products.filter(({ detail }) => detail.sponsor),
  ];
  expect(gifted.length).toBeGreaterThan(1);
  expect(render().match(/<em>협찬<\/em>/g)).toHaveLength(gifted.length);
});

it("등록한 것이 없으면 빈 사진이나 빈 칸을 두지 않는다", () => {
  const html = render();
  expect(html).not.toContain("<img");
  expect(html).not.toContain("sm-mirror");
  expect(html).not.toContain("sm-vote");
  expect(html).not.toContain("sm-steps");
});

it("진열을 만들지 않았으면 바로 보내는 상품을 거울 아래에 둔다", () => {
  const { latest } = sampleData.home;
  state.home = { ...empty(), latest };
  expect(names(render(), latest)[0]).toBeGreaterThan(0);
});

it("소개 사진을 등록하고 제거해도 사진 자리를 남긴다", () => {
  const creator = sampleData.home.creator!;
  const photo = (value: typeof creator) =>
    renderToStaticMarkup(createElement(ArtistPhoto, { creator: value }));
  const blank = { ...creator, image: undefined, phoneImage: undefined };
  expect(photo(blank)).toContain('class="sm-about-outline" aria-hidden="true"');
  expect(photo(creator)).toContain(creator.image!.url);
  expect(photo(creator)).toContain(creator.phoneImage!.url);
  expect(photo({ ...creator, image: undefined })).toContain(
    creator.phoneImage!.url,
  );
  expect(photo(blank)).not.toContain("<img");
});
