"use client";
import { useState } from "react";
import { Trash2, X } from "lucide-react";
import { Button } from "@/lib/components/ui/button";
import { Checkbox } from "@/lib/components/ui/checkbox";
import { DatePicker } from "@/lib/components/ui/date-picker";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import type { ProductView } from "@/lib/commerce";
import { addDays, kstDay } from "@/lib/kst";
import type { StorefrontInput } from "@/lib/storefront";
import { ImageField } from "@/services/admin/_components";
import { ProductPicker } from "./product-picker";

type Look = StorefrontInput["banners"][number];

/** 날짜마다 거울 앞에서 찍은 사진과 그날 입은 상품. 최근 여섯 날은 홈의 거울에, 나머지는 날짜별 옷 화면에 나온다. */
export function LookFields({
  looks,
  products,
  onChange,
}: {
  looks: Look[];
  products: Pick<ProductView, "id" | "name">[];
  onChange(looks: Look[]): void;
}) {
  const [today] = useState(() => kstDay(new Date()));
  const update = (index: number, patch: Partial<Look>) =>
    onChange(
      looks.map((look, i) => (i === index ? { ...look, ...patch } : look)),
    );
  return (
    <section className="space-y-4">
      <ImageField
        label="새 날짜 올리기"
        helperText="가로 16:9 사진입니다. 휴대폰을 같은 자리에 두고 찍으면 날짜를 넘길 때 옷만 바뀝니다. 최대 120장."
        disabled={looks.length >= 120}
        onImage={(image) => {
          const latest = looks
            .flatMap(({ day }) => day ?? [])
            .toSorted()
            .at(-1);
          onChange([
            {
              image,
              alt: "",
              href: "/looks",
              enabled: true,
              day: latest && latest >= today ? addDays(latest, 1) : today,
              text: "",
              productIds: [],
            },
            ...looks,
          ]);
        }}
      />
      {looks.map((look, index) => {
        const name = look.day ?? `사진 ${index + 1}`;
        const worn = look.productIds ?? [];
        return (
          <section
            key={look.image.url + index}
            aria-label={name}
            className="grid gap-4 border border-border p-4 sm:grid-cols-[15rem_1fr]"
          >
            <div className="space-y-3">
              <img
                src={look.image.thumb ?? look.image.url}
                width={look.image.width}
                height={look.image.height}
                alt={look.alt}
                className="h-auto w-full"
              />
              {look.phoneImage && (
                <div className="flex items-end gap-2">
                  <img
                    src={look.phoneImage.thumb ?? look.phoneImage.url}
                    width={look.phoneImage.width}
                    height={look.phoneImage.height}
                    alt={`${name} 휴대폰 사진`}
                    className="h-28 w-auto"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => update(index, { phoneImage: undefined })}
                  >
                    제거
                  </Button>
                </div>
              )}
              <ImageField
                label={look.phoneImage ? "휴대폰 사진 바꾸기" : "휴대폰 사진"}
                helperText="세로 4:5. 비우면 큰 사진을 잘라 씁니다."
                onImage={(phoneImage) => update(index, { phoneImage })}
              />
            </div>
            <div className="space-y-3">
              <TextField label="입은 날">
                <DatePicker
                  value={look.day ?? ""}
                  onChange={(day) => update(index, { day: day || undefined })}
                  triggerProps={{ "aria-label": `${name} 입은 날` }}
                />
              </TextField>
              <TextField label="한 줄">
                <Input
                  value={look.text ?? ""}
                  maxLength={120}
                  onChange={(event) =>
                    update(index, { text: event.target.value })
                  }
                />
              </TextField>
              <TextField
                label="사진 설명"
                helperText="화면을 읽어 주는 기능이 읽습니다."
                required
              >
                <Input
                  value={look.alt}
                  maxLength={160}
                  onChange={(event) =>
                    update(index, { alt: event.target.value })
                  }
                />
              </TextField>
              <div className="flex flex-wrap items-center gap-2">
                {worn.map((id) => {
                  const product = products.find((item) => item.id === id);
                  return (
                    <Button
                      key={id}
                      size="sm"
                      variant="secondary"
                      aria-label={`${name}에서 ${product?.name ?? "상품"} 빼기`}
                      onClick={() =>
                        update(index, {
                          productIds: worn.filter((item) => item !== id),
                        })
                      }
                    >
                      {product?.name ?? "숨긴 상품"} <X />
                    </Button>
                  );
                })}
                {worn.length < 6 && (
                  <ProductPicker
                    label={`${name}에 입은 상품 더하기`}
                    products={products.filter(({ id }) => !worn.includes(id))}
                    value=""
                    onChange={(id) =>
                      update(index, { productIds: [...worn, id] })
                    }
                  />
                )}
              </div>
              <div className="flex items-center justify-between gap-3">
                <label className="flex items-center gap-2">
                  <Checkbox
                    checked={look.enabled}
                    onCheckedChange={(enabled) =>
                      update(index, { enabled: enabled === true })
                    }
                  />
                  사이트에 보이기
                </label>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`${name} 지우기`}
                  onClick={() => onChange(looks.filter((_, i) => i !== index))}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          </section>
        );
      })}
    </section>
  );
}
