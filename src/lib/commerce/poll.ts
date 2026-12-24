import { z } from "zod";
import { imageSchema } from "./image";
import type { ProductView, SkuOption } from "./index";

/** 색 하나와 길이 하나를 고른 조합. 값은 상품 SKU 의 옵션 값과 같다. */
export const choiceSchema = z.object({
  color: z.string().trim().min(1, "색을 적어 주세요.").max(60),
  length: z.string().trim().min(1, "길이를 적어 주세요.").max(60),
});
export type Choice = z.infer<typeof choiceSchema>;
export const choiceKey = ({ color, length }: Choice) => `${color}/${length}`;

/**
 * 다음 옷 투표. 상품 하나에 한 번 열고 `products.detail.poll` 에 저장한다.
 * 마감 시각이 되면 가장 많이 뽑힌 색과 길이만 남고, 같은 상품의 예약 판매가 그 옵션으로 열린다.
 */
export const pollSchema = z
  .object({
    /** 투표 화면의 제목. 비우면 상품 이름이 나온다. */
    title: z.string().trim().max(60).default(""),
    text: z.string().trim().max(300).default(""),
    closesAt: z
      .string()
      .datetime({ message: "투표를 마감하는 날과 시각을 정해 주세요." }),
    choices: z
      .array(choiceSchema.extend({ image: imageSchema }))
      .min(2, "투표할 조합을 두 개 이상 넣어 주세요.")
      .max(12),
  })
  .refine(
    ({ choices }) => new Set(choices.map(choiceKey)).size === choices.length,
    { path: ["choices"], message: "색과 길이가 같은 조합이 있어요." },
  );
export type Poll = z.infer<typeof pollSchema>;

/** 조합마다 받은 표. `last` 는 그 조합이 마지막 표를 받은 시각(밀리초)이다. */
export type Tally = { counts: number[]; leader: number };
/**
 * 표를 센다. 많이 받은 조합이 앞서고, 수가 같으면 그 수에 먼저 닿은 쪽이 앞선다. 표가 없으면 맨 앞의 조합이다.
 * 서버와 견본 상점이 모두 이 함수로 정한다.
 */
export function tallyOf(
  poll: Pick<Poll, "choices">,
  votes: { choice: string; at: number }[],
): Tally {
  const rows = poll.choices.map((choice) => {
    const mine = votes.filter((vote) => vote.choice === choiceKey(choice));
    return {
      count: mine.length,
      last: Math.max(0, ...mine.map((vote) => vote.at)),
    };
  });
  const leader = rows.reduce(
    (best, row, index) =>
      row.count > rows[best].count ||
      (row.count === rows[best].count && row.last < rows[best].last)
        ? index
        : best,
    0,
  );
  return { counts: rows.map((row) => row.count), leader };
}

type Polled = { detail: { poll?: Poll | null }; votes: Tally | null };
export type PollState =
  | { state: "none"; poll: null; picked: null }
  /** 투표받는 중. */
  | { state: "voting"; poll: Poll; picked: null }
  /** 마감했다. `picked` 만 만든다. */
  | { state: "decided"; poll: Poll; picked: Poll["choices"][number] };
export function pollAt({ detail, votes }: Polled, now: number): PollState {
  const { poll } = detail;
  if (!poll) return { state: "none", poll: null, picked: null };
  if (now < new Date(poll.closesAt).getTime())
    return { state: "voting", poll, picked: null };
  return {
    state: "decided",
    poll,
    picked: poll.choices[votes?.leader ?? 0] ?? poll.choices[0],
  };
}
/** 이 옵션이 뽑힌 조합인지. */
export const matches = (options: SkuOption[], { color, length }: Choice) =>
  options.some(({ value }) => value === color) &&
  options.some(({ value }) => value === length);

/** 지금 고를 수 있는 옵션. 투표를 마친 상품은 뽑힌 조합만 남는다. */
export function skusAt<T extends { options: SkuOption[] }>(
  product: Polled & { skus: T[] },
  now: number,
): T[] {
  const { picked } = pollAt(product, now);
  return picked
    ? product.skus.filter((sku) => matches(sku.options, picked))
    : product.skus;
}
/** 지금 보여 줄 사진. 투표를 마친 상품은 뽑힌 조합의 사진이 맨 앞에 온다. */
export function imagesAt<
  T extends Polled & { images: Poll["choices"][number]["image"][] },
>(product: T, now: number): T["images"] {
  const { picked, poll } = pollAt(product, now);
  if (!picked) return product.images;
  const others = new Set(poll.choices.map(({ image }) => image.url));
  return [
    picked.image,
    ...product.images.filter(({ url }) => !others.has(url)),
  ];
}
/** 장바구니와 주문에 남기는 사진. 투표한 조합의 사진, 옵션에 연결한 사진, 첫 사진 순서로 찾는다. */
export function photoFor(
  { images, detail }: Pick<ProductView, "images" | "detail">,
  options: SkuOption[],
) {
  const linked = detail.swatches.find(
    ({ value, image }) =>
      image && options.some((option) => option.value === value),
  )?.image;
  return (
    detail.poll?.choices.find((choice) => matches(options, choice))?.image ??
    images.find(({ url }) => url === linked) ??
    images[0] ??
    null
  );
}
