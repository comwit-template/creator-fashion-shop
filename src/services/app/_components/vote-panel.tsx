"use client";
import Link from "next/link";
import { useState } from "react";
import {
  cancelUntil,
  canBuy,
  choiceKey,
  longDay,
  momentLabel,
  pollAt,
  saleAt,
  shortDay,
  weekday,
  type ProductView,
} from "@/lib/commerce";
import { Alert } from "@/lib/components/ui/alert";
import { Button } from "@/lib/components/ui/button";
import { kstDay } from "@/lib/kst";
import { sampleShop } from "@/lib/shop-mode";
import { useHydrated } from "@/lib/use-hydrated";
import { useUser } from "@/services/app/state/user";
import { useVotes } from "@/services/app/state/votes";

/**
 * 다음 옷 투표. 색과 길이를 고르면 그 조합의 사진으로 바뀌고, 한 사람이 한 번 투표한다.
 * 마감 시각이 지나면 뽑힌 한 벌과 예약 단추로 바뀐다. 투표는 관리자 상품 수정의 "투표"에서 연다.
 */
export function VotePanel({
  product,
  now,
  heading: Heading = "h2",
}: {
  product: ProductView;
  now: number;
  heading?: "h1" | "h2";
}) {
  const { poll, picked } = pollAt(product, now);
  const me = useUser((s) => s.me.data);
  const votes = useVotes((s) => ({
    mine: me ? s.mine.load(me.id).data : {},
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const [chosen, setChosen] = useState<{ color: string; length: string }>();
  // 이 브라우저에만 있는 견본 표를 서버가 그린 첫 화면과 맞춘 다음에 그린다.
  const hydrated = useHydrated();
  if (!poll) return null;
  const mine = hydrated ? votes.mine[product.id] : undefined;
  const voted = poll.choices.find((choice) => choiceKey(choice) === mine);
  const shown =
    picked ??
    poll.choices.find(
      ({ color, length }) =>
        color === chosen?.color && length === chosen.length,
    ) ??
    voted ??
    poll.choices[0];
  const colors = [...new Set(poll.choices.map(({ color }) => color))];
  const lengths = [...new Set(poll.choices.map(({ length }) => length))];
  /** 없는 조합을 고르면 그 색이나 길이가 있는 첫 조합으로 옮긴다. */
  const pick = (next: { color?: string; length?: string }) => {
    const want = { ...shown, ...next };
    setChosen(
      poll.choices.find((choice) => choiceKey(choice) === choiceKey(want)) ??
        poll.choices.find(
          ({ color, length }) => color === next.color || length === next.length,
        ),
    );
  };
  const count = (index: number) =>
    Math.max(
      product.votes?.counts[index] ?? 0,
      choiceKey(poll.choices[index]) === mine ? 1 : 0,
    );
  const sale = saleAt(product.rounds, now);
  const { round } = sale;
  const closing = kstDay(new Date(poll.closesAt));
  return (
    <section className="sm-vote" aria-label="다음 옷 투표">
      <div className="sm-vote-photo">
        {poll.choices.map(({ color, length, image }) => {
          const on = choiceKey({ color, length }) === choiceKey(shown);
          return (
            <img
              key={image.url}
              src={image.url}
              width={image.width}
              height={image.height}
              alt={on ? `${color}, ${length} 길이 ${product.name}` : ""}
              data-on={on || undefined}
              loading="lazy"
            />
          );
        })}
      </div>
      <div className="sm-vote-body">
        <Heading>
          {picked
            ? `${product.name}, ${picked.color} ${picked.length} 길이로 정했어요`
            : poll.title || product.name}
        </Heading>
        {!picked && poll.text && <p>{poll.text}</p>}
        {picked ? (
          <p>{product.description}</p>
        ) : (
          <div className="sm-vote-picks">
            <fieldset>
              <legend>색상</legend>
              {colors.map((color) => (
                <Button
                  key={color}
                  variant="plain"
                  size="none"
                  aria-pressed={shown.color === color}
                  onClick={() => pick({ color })}
                >
                  <span
                    aria-hidden="true"
                    className="sm-swatch"
                    style={{
                      background: product.detail.swatches.find(
                        ({ value }) => value === color,
                      )?.color,
                    }}
                  />
                  {color}
                </Button>
              ))}
            </fieldset>
            <fieldset>
              <legend>길이</legend>
              {lengths.map((length) => (
                <Button
                  key={length}
                  variant="plain"
                  size="none"
                  aria-pressed={shown.length === length}
                  onClick={() => pick({ length })}
                >
                  {length}
                </Button>
              ))}
            </fieldset>
          </div>
        )}
        {votes.error && <Alert tone="destructive">{votes.error}</Alert>}
        <div className="sm-vote-action">
          {picked ? (
            <Button asChild size="lg">
              <Link href={`/products/${product.id}`}>
                {canBuy(sale) ? "예약 상품 보기" : "상품 보기"}
              </Link>
            </Button>
          ) : !me ? (
            <Button asChild size="lg">
              <Link href="/login">로그인하고 투표하기</Link>
            </Button>
          ) : (
            <Button
              size="lg"
              disabled={!hydrated || votes.busy || Boolean(voted)}
              onClick={() =>
                void votes.actions.cast({
                  productId: product.id,
                  choice: choiceKey(shown),
                })
              }
            >
              {voted
                ? "투표 완료"
                : `${shown.color} ${shown.length}에 투표하기`}
            </Button>
          )}
          <small role="status">
            {picked
              ? round && canBuy(sale)
                ? `예약 주문 마감 ${momentLabel(round.closesAt, now)}`
                : ""
              : voted
                ? `${voted.color} ${voted.length}에 투표했습니다.`
                : "1인 1회 투표할 수 있습니다."}
            {!picked &&
              sampleShop &&
              " 투표는 이 브라우저에만 저장하며 실제 집계에 반영하지 않습니다."}
          </small>
        </div>
        <ul className="sm-tally" aria-label="지금까지 받은 표">
          {poll.choices.map((choice, index) => {
            const { color, length, image } = choice;
            return (
              <li key={choiceKey(choice)}>
                <Button
                  variant="plain"
                  size="none"
                  disabled={Boolean(picked)}
                  aria-label={`${color} ${length}, ${count(index)}표`}
                  aria-pressed={choiceKey(choice) === choiceKey(shown)}
                  onClick={() => setChosen(choice)}
                >
                  <img
                    src={image.thumb ?? image.url}
                    width={image.width}
                    height={image.height}
                    alt=""
                    loading="lazy"
                  />
                  <b>{count(index)}표</b>
                </Button>
              </li>
            );
          })}
        </ul>
        <dl className="sm-plan">
          {!picked && (
            <div>
              <dt>투표 마감</dt>
              <dd>
                <time dateTime={poll.closesAt}>
                  {longDay(closing)} {momentLabel(poll.closesAt, now).slice(-5)}
                </time>
              </dd>
            </div>
          )}
          {round && (
            <>
              <div>
                <dt>예약 주문</dt>
                <dd>
                  {shortDay(kstDay(new Date(round.opensAt)))}부터{" "}
                  {shortDay(kstDay(new Date(round.closesAt)))}까지
                </dd>
              </div>
              <div>
                <dt>발송 예정일</dt>
                <dd>
                  {shortDay(round.shipsOn)} ({weekday(round.shipsOn)})
                </dd>
              </div>
              <div>
                <dt>취소</dt>
                <dd>{shortDay(cancelUntil(round))}까지 즉시 취소 가능</dd>
              </div>
            </>
          )}
        </dl>
      </div>
    </section>
  );
}
