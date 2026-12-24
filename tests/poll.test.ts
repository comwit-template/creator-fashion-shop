import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  choiceKey,
  imagesAt,
  photoFor,
  pollAt,
  pollSchema,
  productSchema,
  skusAt,
  tallyOf,
} from "@/lib/commerce";
import { sampleCart, sampleData, sampleVotes } from "@/lib/sample-shop";
import { write } from "@/lib/sample-shop/browser";

const polled = () => sampleData.products.find(({ detail }) => detail.poll)!;
const keys = () => polled().detail.poll!.choices.map(choiceKey);
const DAY = 24 * 60 * 60 * 1000;

describe("표 세기", () => {
  const { poll } = polled().detail;
  const [a, b, c] = keys();
  it("많이 받은 조합이 앞서고, 수가 같으면 먼저 그 수에 닿은 쪽이 앞선다", () => {
    expect(tallyOf(poll!, []).leader).toBe(0);
    expect(tallyOf(poll!, [{ choice: b, at: 5 }]).leader).toBe(1);
    const tied = [
      { choice: a, at: 1 },
      { choice: b, at: 2 },
      { choice: b, at: 3 },
      { choice: a, at: 9 },
      { choice: c, at: 4 },
    ];
    expect(tallyOf(poll!, tied)).toMatchObject({ leader: 1 });
    expect(tallyOf(poll!, tied).counts.slice(0, 3)).toEqual([2, 2, 1]);
  });
  it("지금은 없는 조합에 넣은 표는 세지 않는다", () => {
    const { counts } = tallyOf(poll!, [{ choice: "초록/발목", at: 1 }]);
    expect(counts.every((count) => count === 0)).toBe(true);
  });
});

describe("마감", () => {
  it("마감 시각이 되는 순간 뽑힌 색과 길이만 남는다", () => {
    const product = {
      ...polled(),
      votes: { counts: keys().map(() => 0), leader: 3 },
    };
    const closes = Date.parse(product.detail.poll!.closesAt);
    expect(pollAt(product, closes - 1).state).toBe("voting");
    expect(skusAt(product, closes - 1)).toEqual(product.skus);
    const { state, picked } = pollAt(product, closes);
    expect(state).toBe("decided");
    const left = skusAt(product, closes);
    expect(left.length).toBeGreaterThan(0);
    expect(left.length).toBeLessThan(product.skus.length);
    for (const { options } of left) {
      const values = options.map(({ value }) => value);
      expect(values).toContain(picked!.color);
      expect(values).toContain(picked!.length);
      expect(photoFor(product, options)).toEqual(picked!.image);
    }
    expect(imagesAt(product, closes)[0]).toEqual(picked!.image);
  });
});

describe("관리자 입력", () => {
  const input = () => {
    const { rounds, ...product } = structuredClone(polled());
    const absolute = <T>(value: T): T =>
      JSON.parse(
        JSON.stringify(value).replaceAll('"/sample/', '"https://a.invalid/'),
      );
    return absolute({
      ...product,
      id: undefined,
      categoryId: null,
      rounds: rounds.map(({ id: _id, soldOut: _soldOut, ...rest }) => rest),
      skus: product.skus.map(({ id: _id, ...sku }) => sku),
    });
  };
  it("견본의 투표를 그대로 저장할 수 있다", () => {
    expect(productSchema.safeParse(input()).error).toBeUndefined();
  });
  it("투표가 끝나기 전에 여는 예약과, 팔 옵션이 없는 조합을 받지 않는다", () => {
    const early = input();
    early.rounds[0].opensAt = new Date(
      Date.parse(early.detail.poll!.closesAt) - 1,
    ).toISOString();
    expect(productSchema.safeParse(early).success).toBe(false);
    expect(productSchema.safeParse({ ...input(), rounds: [] }).success).toBe(
      false,
    );
    const missing = input();
    missing.detail.poll!.choices[0].color = "초록";
    expect(productSchema.safeParse(missing).success).toBe(false);
  });
  it("같은 조합을 두 번 넣을 수 없다", () => {
    const { poll } = input().detail;
    const [first] = poll!.choices;
    expect(
      pollSchema.safeParse({ ...poll, choices: [first, first] }).success,
    ).toBe(false);
  });
});

describe("견본 투표", () => {
  beforeEach(() => {
    const saved = new Map<string, string>();
    const localStorage = {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => void saved.set(key, value),
    };
    vi.stubGlobal("window", { localStorage });
    vi.stubGlobal("localStorage", localStorage);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.now());
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  it("0표에서 시작해 한 사람이 한 번만 고른다", async () => {
    expect(polled().votes!.counts.every((count) => count === 0)).toBe(true);
    const choice = keys()[2];
    await sampleVotes.cast({ productId: polled().id, choice });
    expect(await sampleVotes.mine()).toEqual({ [polled().id]: choice });
    expect(polled().votes).toEqual({
      counts: keys().map((key) => Number(key === choice)),
      leader: 2,
    });
    await expect(
      sampleVotes.cast({ productId: polled().id, choice: keys()[0] }),
    ).rejects.toThrow("이미 투표했어요");
  });
  it("없는 조합과 투표가 없는 상품은 받지 않는다", async () => {
    await expect(
      sampleVotes.cast({ productId: polled().id, choice: "초록/발목" }),
    ).rejects.toThrow("확인해 주세요");
    const plain = sampleData.products.find(({ detail }) => !detail.poll)!;
    await expect(
      sampleVotes.cast({ productId: plain.id, choice: keys()[0] }),
    ).rejects.toThrow("확인해 주세요");
  });
  it("투표하는 동안에는 담을 수 없다", async () => {
    write("sample-shop:cart", {});
    vi.setSystemTime(Date.now() + DAY);
    await expect(
      sampleCart.setQuantity(polled().skus[0].id, 1),
    ).rejects.toThrow("아직 열지 않았어요");
  });
});
