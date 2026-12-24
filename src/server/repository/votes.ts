import "server-only";
import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/server/db";
import { pollVotes, products } from "@/server/db/schema";
import {
  choiceKey,
  matches,
  pollAt,
  productDetailSchema,
  tallyOf,
  type ProductDetail,
  type SkuOption,
  type Tally,
} from "@/lib/commerce";
import { atomic } from "./atomic";
import { ensure, stamp, type Executor } from "./commerce-support";
import { uuid } from "./id";

type Row = Pick<typeof products.$inferSelect, "id" | "detail">;
const detailOf = (row: Row): ProductDetail =>
  productDetailSchema.parse(JSON.parse(row.detail));

/** 투표하는 상품의 표. 투표가 없는 상품은 null 이다. */
export async function talliesOf(tx: Executor, rows: Row[]) {
  const polls = rows.flatMap((row) => {
    const { poll } = detailOf(row);
    return poll ? [{ id: row.id, poll }] : [];
  });
  const result = new Map<string, Tally | null>(
    rows.map(({ id }) => [id, null]),
  );
  if (!polls.length) return result;
  const votes = await tx
    .select()
    .from(pollVotes)
    .where(
      inArray(
        pollVotes.productId,
        polls.map(({ id }) => id),
      ),
    );
  for (const { id, poll } of polls)
    result.set(
      id,
      tallyOf(
        poll,
        votes
          .filter((vote) => vote.productId === id)
          .map(({ choice, createdAt }) => ({
            choice,
            at: createdAt.getTime(),
          })),
      ),
    );
  return result;
}

/** 이 손님이 고른 조합. 상품 id 마다 '색/길이' 하나다. */
export async function findMine(customerId: string) {
  const db = await getDb();
  const rows = await db
    .select({ productId: pollVotes.productId, choice: pollVotes.choice })
    .from(pollVotes)
    .where(eq(pollVotes.customerId, customerId));
  return Object.fromEntries(rows.map((row) => [row.productId, row.choice]));
}

/** 한 사람이 한 번만 고른다. 마감 시각은 서버의 지금으로 본다. */
export async function cast(
  input: { productId: string; choice: string },
  customerId: string,
) {
  await atomic(async (tx, add) => {
    const [product] = await tx
      .select()
      .from(products)
      .where(eq(products.id, input.productId));
    ensure(
      product && !product.deletedAt && product.status === "active",
      "투표를 찾을 수 없어요.",
      "NOT_FOUND",
    );
    const { state, poll } = pollAt(
      { detail: detailOf(product), votes: null },
      Date.now(),
    );
    ensure(state !== "none", "투표를 찾을 수 없어요.", "NOT_FOUND");
    ensure(state === "voting", "투표가 끝났어요.", "CLOSED");
    ensure(
      poll.choices.some((choice) => choiceKey(choice) === input.choice),
      "고른 색과 길이를 확인해 주세요.",
    );
    const mine = await tx
      .select({ productId: pollVotes.productId })
      .from(pollVotes)
      .where(eq(pollVotes.customerId, customerId));
    ensure(
      mine.every((vote) => vote.productId !== product.id),
      "이미 투표했어요. 한 사람이 한 번 고를 수 있어요.",
      "VOTED",
    );
    add(
      tx.insert(pollVotes).values({
        id: uuid(),
        productId: product.id,
        customerId,
        choice: input.choice,
        ...stamp(),
      }),
    );
  });
}

/** 투표로 정하는 상품은 마감한 뒤에, 뽑힌 색과 길이만 살 수 있다. 장바구니와 주문이 함께 쓴다. */
export async function requirePicked(
  tx: Executor,
  lines: {
    product: Row & { name: string };
    sku: { options: string };
  }[],
) {
  const tallies = await talliesOf(
    tx,
    lines.map(({ product }) => product),
  );
  for (const { product, sku } of lines) {
    const { state, picked } = pollAt(
      { detail: detailOf(product), votes: tallies.get(product.id) ?? null },
      Date.now(),
    );
    ensure(
      state !== "voting",
      `${product.name}: 아직 투표하고 있어요.`,
      "NOT_OPEN",
    );
    ensure(
      !picked || matches(JSON.parse(sku.options) as SkuOption[], picked),
      `${product.name}: 투표에서 뽑힌 색과 길이만 만들어요.`,
      "NOT_PICKED",
    );
  }
}

/** 끝난 투표는 고칠 수 없고, 표가 들어온 조합은 지울 수 없다. */
export async function ensurePollKept(
  tx: Executor,
  existing: Row,
  next: ProductDetail,
) {
  const saved = detailOf(existing).poll;
  if (!saved) return;
  const same = JSON.stringify(saved) === JSON.stringify(next.poll ?? null);
  ensure(
    same || new Date(saved.closesAt).getTime() > Date.now(),
    "끝난 투표는 고칠 수 없어요.",
  );
  const votes = await tx
    .select({ choice: pollVotes.choice })
    .from(pollVotes)
    .where(eq(pollVotes.productId, existing.id));
  const kept = new Set(next.poll?.choices.map(choiceKey));
  ensure(
    votes.every(({ choice }) => kept.has(choice)),
    "표가 들어온 색과 길이는 빼거나 이름을 바꿀 수 없어요.",
  );
}
