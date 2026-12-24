"use client";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/lib/components/ui/button";
import { DatePicker } from "@/lib/components/ui/date-picker";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import { TimePicker } from "@/lib/components/ui/time-picker";
import type { Poll, ProductInput } from "@/lib/commerce";
import { addDays, fromKst, kstDay, kstTime } from "@/lib/kst";
import { ImageField } from "@/services/admin/_components";

const COLOR = "색";
const LENGTH = "길이";

/**
 * 색과 길이를 손님이 정하는 투표. 마감하면 가장 많이 뽑힌 조합만 남고, 위의 예약 판매가 그 옵션으로 열린다.
 * 조합은 SKU 옵션 "색"과 "길이"에서 고른다. 투표가 끝나면 고칠 수 없다.
 */
export function PollEditor({
  draft,
  onChange,
}: {
  draft: ProductInput;
  onChange(poll: Poll | null): void;
}) {
  const [opened] = useState(() => Date.now());
  const today = kstDay(new Date(opened));
  const poll = draft.detail.poll ?? null;
  const values = (name: string) => [
    ...new Set(
      draft.skus.flatMap(({ options }) =>
        options.flatMap((option) =>
          option.name === name && option.value ? option.value : [],
        ),
      ),
    ),
  ];
  const left = values(COLOR)
    .flatMap((color) => values(LENGTH).map((length) => ({ color, length })))
    .filter(
      ({ color, length }) =>
        !poll?.choices.some(
          (choice) => choice.color === color && choice.length === length,
        ),
    );
  if (!poll)
    return (
      <section className="flex items-center justify-between gap-3">
        <h2 className="text-title-lg">투표</h2>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() =>
            onChange({
              title: "",
              text: "",
              closesAt: fromKst(addDays(today, 10), "23:59").toISOString(),
              choices: [],
            })
          }
        >
          색과 길이를 투표로 정하기
        </Button>
      </section>
    );
  const closes = new Date(poll.closesAt);
  const over = closes.getTime() <= opened;
  const update = (patch: Partial<Poll>) => onChange({ ...poll, ...patch });
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-title-lg">투표</h2>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={over}
          onClick={() => onChange(null)}
        >
          투표 없애기
        </Button>
      </div>
      <fieldset
        disabled={over}
        className="grid gap-3 border border-border p-3 sm:grid-cols-2"
      >
        <TextField label="제목" helperText="비우면 상품 이름이 나옵니다.">
          <Input
            value={poll.title}
            maxLength={60}
            onChange={(event) => update({ title: event.target.value })}
          />
        </TextField>
        <TextField label="마감">
          <div className="grid grid-cols-[1.4fr_1fr] gap-2">
            <DatePicker
              value={kstDay(closes)}
              onChange={(day) =>
                day &&
                update({
                  closesAt: fromKst(day, kstTime(closes)).toISOString(),
                })
              }
              triggerProps={{ "aria-label": "투표 마감하는 날" }}
            />
            <TimePicker
              value={kstTime(closes)}
              onChange={(time) =>
                time &&
                update({
                  closesAt: fromKst(kstDay(closes), time).toISOString(),
                })
              }
            />
          </div>
        </TextField>
        <TextField label="한 줄" className="sm:col-span-2">
          <Input
            value={poll.text}
            maxLength={300}
            onChange={(event) => update({ text: event.target.value })}
          />
        </TextField>
        <ul className="grid grid-cols-3 gap-3 sm:col-span-2 sm:grid-cols-6">
          {poll.choices.map((choice, index) => (
            <li key={choice.image.url + index} className="space-y-1">
              <img
                src={choice.image.thumb ?? choice.image.url}
                width={choice.image.width}
                height={choice.image.height}
                alt=""
                className="aspect-[4/5] w-full object-cover"
              />
              <div className="flex items-center justify-between text-body-sm">
                {choice.color} {choice.length}
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`${choice.color} ${choice.length} 빼기`}
                  onClick={() =>
                    update({
                      choices: poll.choices.filter((_, i) => i !== index),
                    })
                  }
                >
                  <Trash2 />
                </Button>
              </div>
            </li>
          ))}
        </ul>
        {left.map((choice) => (
          <ImageField
            key={`${choice.color}/${choice.length}`}
            label={`${choice.color} ${choice.length} 사진`}
            helperText="세로 4:5. 모두 같은 자리에서 찍으면 색과 길이만 바뀝니다."
            onImage={(image) =>
              update({ choices: [...poll.choices, { ...choice, image }] })
            }
          />
        ))}
        {!poll.choices.length && !left.length && (
          <p className="text-body-sm text-muted-foreground sm:col-span-2">
            먼저 아래 SKU에 옵션 이름 “{COLOR}”과 “{LENGTH}”를 넣어 주세요.
          </p>
        )}
      </fieldset>
    </section>
  );
}
