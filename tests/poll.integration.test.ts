import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { v7 as uuid } from "uuid";
import type { Database } from "@/server/db";
import * as schema from "@/server/db/schema";
import {
  emptyProductDetail,
  pollAt,
  skusAt,
  type ProductInput,
  type RoundInput,
} from "@/lib/commerce";
import { presentProduct } from "@/server/commerce/presenters";
import { fromKst } from "@/lib/kst";

const context = vi.hoisted(() => ({ db: null as Database | null }));
vi.mock("@/server/db", () => ({ getDb: async () => context.db! }));
vi.mock("@/server/config", () => ({
  config: {
    SHOP_NAME: "Test shop",
    COMWIT_STORAGE_PUBLIC_BASE_URL: "https://assets.invalid",
    SHOP_SHIPPING_FEE: "3000",
    SHOP_FREE_SHIPPING_THRESHOLD: "50000",
    STOCK_RESERVATION_MINUTES: "30",
    PAYMENT_MODE: "test",
    TOSS_CLIENT_KEY: "test_gck_fixture_only",
    TOSS_SECRET_KEY: "test_gsk_fixture_only",
    TOSS_MID: "test-merchant",
    APP_URL: "http://localhost:3000",
  },
}));
import {
  cartRepository,
  catalogRepository,
  orderRepository,
  voteRepository,
} from "@/server/repository";

let dir: string;
let client: Client;
const customer = { id: "customer", email: "customer@example.test" };
const other = { id: "other", email: "other@example.test" };
const address = {
  name: "Test",
  phone: "01000000000",
  postalCode: "12345",
  address: "Test address",
  detail: "",
  memo: "",
};
const clock = (day: string, time: string, ms = 0) =>
  vi.setSystemTime(fromKst(day, time).getTime() + ms);
/** 1월 3일 23:59 에 투표를 마감하고, 4일 10:00 부터 8일 23:59 까지 예약을 받는다. */
const CLOSES = fromKst("2027-01-03", "23:59").toISOString();
const january: RoundInput = {
  opensAt: fromKst("2027-01-04", "10:00").toISOString(),
  closesAt: fromKst("2027-01-08", "23:59").toISOString(),
  cutsOn: "2027-01-11",
  sewsOn: "2027-01-18",
  shipsOn: "2027-01-21",
};
beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), "poll-test-"));
  client = createClient({ url: `file:${join(dir, "db.sqlite")}` });
  context.db = drizzle(client, { schema }) as unknown as Database;
  await migrate(context.db, { migrationsFolder: "./migrations" });
  vi.useFakeTimers({ toFake: ["Date"] });
  clock("2027-01-02", "12:00");
  for (const user of [customer, other])
    await context.db.insert(schema.appAuthUser).values({
      ...user,
      name: user.id,
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  client.close();
  rmSync(dir, { recursive: true, force: true });
});

const choices = [
  { color: "연파랑", length: "발목" },
  { color: "연파랑", length: "무릎" },
  { color: "벽돌", length: "무릎" },
];
/** 관리자가 올린 사진. media_assets 가 ready 여야 저장된다. */
async function photo(name: string) {
  const storageKey = `products/${name}.webp`;
  const image = {
    url: `https://assets.invalid/${storageKey}`,
    width: 960,
    height: 1200,
  };
  await context.db!.insert(schema.mediaAssets).values({
    id: uuid(),
    storageKey,
    status: "ready",
    image: JSON.stringify(image),
    ownerId: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  return image;
}
async function dress() {
  const input: ProductInput = {
    name: "셔츠 원피스",
    slug: "shirt-dress",
    categoryId: null,
    description: "",
    status: "active",
    images: [],
    detail: {
      ...emptyProductDetail(),
      poll: {
        title: "",
        text: "",
        closesAt: CLOSES,
        choices: await Promise.all(
          choices.map(async (choice, index) => ({
            ...choice,
            image: await photo(`choice-${index}`),
          })),
        ),
      },
    },
    rounds: [january] as ProductInput["rounds"],
    skus: choices.map(({ color, length }, index) => ({
      code: `dress-${index}`,
      options: [
        { name: "색", value: color },
        { name: "길이", value: length },
      ],
      price: 96000,
      active: true,
    })),
  };
  const id = await catalogRepository.save(input, "admin");
  const { skus } = await catalogRepository.findById(id);
  for (const sku of skus)
    await catalogRepository.adjustStock(
      { skuId: sku.id, quantity: 10, reason: "입고", requestKey: uuid() },
      "admin",
    );
  const sku = (index: number) =>
    skus.find(({ code }) => code === `dress-${index}`)!.id;
  return { id, input, sku };
}
const key = (index: number) =>
  `${choices[index].color}/${choices[index].length}`;
const find = async (id: string) =>
  presentProduct(await catalogRepository.findById(id, true));
const order = (skuId: string) =>
  orderRepository.create(
    { items: [{ skuId, quantity: 1 }], address, requestKey: uuid() },
    customer,
  );

it("한 사람이 한 번 투표하고, 표를 그대로 센다", async () => {
  const { id } = await dress();
  expect((await find(id)).votes).toEqual({ counts: [0, 0, 0], leader: 0 });
  await voteRepository.cast({ productId: id, choice: key(2) }, customer.id);
  await expect(
    voteRepository.cast({ productId: id, choice: key(0) }, customer.id),
  ).rejects.toMatchObject({ code: "VOTED" });
  expect((await find(id)).votes).toEqual({ counts: [0, 0, 1], leader: 2 });
  expect(await voteRepository.findMine(customer.id)).toEqual({ [id]: key(2) });
  expect(await voteRepository.findMine(other.id)).toEqual({});
});

it("동시에 두 번 보내도 한 표만 남는다", async () => {
  const { id } = await dress();
  const results = await Promise.allSettled(
    [0, 1].map((index) =>
      voteRepository.cast({ productId: id, choice: key(index) }, customer.id),
    ),
  );
  expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(
    1,
  );
  const { counts } = (await find(id)).votes!;
  expect(counts.reduce((sum, count) => sum + count, 0)).toBe(1);
});

it("마감하면 투표를 막고, 가장 많이 뽑힌 옷만 예약으로 판다", async () => {
  const { id, sku } = await dress();
  await expect(order(sku(1))).rejects.toMatchObject({ code: "NOT_OPEN" });
  await voteRepository.cast({ productId: id, choice: key(1) }, customer.id);
  clock("2027-01-03", "23:59", -1);
  expect(pollAt(await find(id), Date.now()).state).toBe("voting");
  clock("2027-01-03", "23:59");
  await expect(
    voteRepository.cast({ productId: id, choice: key(0) }, other.id),
  ).rejects.toMatchObject({ code: "CLOSED" });
  expect(pollAt(await find(id), Date.now()).picked).toMatchObject(choices[1]);
  // 정해졌어도 예약을 여는 시각까지는 팔지 않는다.
  await expect(order(sku(1))).rejects.toMatchObject({ code: "NOT_OPEN" });

  clock("2027-01-04", "10:00");
  expect(skusAt(await find(id), Date.now()).map((item) => item.id)).toEqual([
    sku(1),
  ]);
  await expect(order(sku(0))).rejects.toMatchObject({ code: "NOT_PICKED" });
  await expect(
    cartRepository.setQuantity(customer.id, sku(0), 1),
  ).rejects.toThrow("뽑힌 색과 길이만");
  await cartRepository.setQuantity(customer.id, sku(1), 1);
  const { id: orderId } = await order(sku(1));
  const { items } = await orderRepository.findById(orderId);
  expect(items[0].round).toMatchObject({ shipsOn: "2027-01-21" });
  expect(items[0].image).toContain("choice-1");
});

it("표가 하나도 없으면 맨 앞의 조합으로 연다", async () => {
  const { sku } = await dress();
  clock("2027-01-05", "12:00");
  await expect(order(sku(0))).resolves.toMatchObject({ status: "pending" });
  await expect(order(sku(2))).rejects.toMatchObject({ code: "NOT_PICKED" });
});

it("표가 들어온 조합은 지울 수 없고, 끝난 투표는 고칠 수 없다", async () => {
  const { id, input } = await dress();
  await voteRepository.cast({ productId: id, choice: key(0) }, customer.id);
  const { skus } = await catalogRepository.findById(id);
  const save = (poll: NonNullable<ProductInput["detail"]["poll"]>) =>
    catalogRepository.save(
      {
        ...input,
        id,
        rounds: undefined,
        detail: { ...input.detail, poll },
        skus: input.skus.map((sku) => ({
          ...sku,
          id: skus.find(({ code }) => code === sku.code)!.id,
        })),
      },
      "admin",
    );
  const poll = input.detail.poll!;
  await expect(
    save({ ...poll, choices: poll.choices.slice(1) }),
  ).rejects.toThrow("표가 들어온");
  await expect(
    save({ ...poll, choices: poll.choices.slice(0, 2) }),
  ).resolves.toBe(id);
  clock("2027-01-04", "09:00");
  await expect(save({ ...poll, title: "바꾼 제목" })).rejects.toThrow(
    "끝난 투표",
  );
  await expect(
    save({ ...poll, choices: poll.choices.slice(0, 2) }),
  ).resolves.toBe(id);
});
