"use client";
import { useState } from "react";
import { useStorefront } from "@/services/admin/state/storefront";
import { useAdminCatalog } from "@/services/admin/state/catalog";
import { useMedia } from "@/services/admin/state/media";
import { creatorSchema, type StorefrontInput } from "@/lib/storefront";
import { CreatorFields } from "./creator-fields";
import { LookFields } from "./look-fields";
import { Button } from "@/lib/components/ui/button";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import { Checkbox } from "@/lib/components/ui/checkbox";
import { Alert } from "@/lib/components/ui/alert";
import { Pager } from "@/lib/components/ui/pager";
import {
  AdminPage,
  AdminSection,
  ImageField,
} from "@/services/admin/_components";

export function StorefrontEditor() {
  const state = useStorefront((s) => ({
    data: s.data.load(),
    actions: s.actions,
  }));
  if (state.data.isError)
    return (
      <Alert tone="destructive">
        홈 콘텐츠를 불러오지 못했습니다.
        <Button onClick={() => void state.actions.refresh()}>다시 시도</Button>
      </Alert>
    );
  if (!state.data.data) return <p role="status">홈 콘텐츠를 불러오는 중…</p>;
  return (
    <Editor key={JSON.stringify(state.data.data)} initial={state.data.data} />
  );
}
function Editor({ initial }: { initial: StorefrontInput }) {
  const [draft, setDraft] = useState(initial);
  const settings = useStorefront((s) => ({
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const media = useMedia((s) => ({
    busy: s.isSaving,
    error: s.error,
  }));
  const catalog = useAdminCatalog((s) => ({
    list: s.list.load({
      filter: s.filter,
      pageable: { page: s.page, limit: 20 },
    }),
    filter: s.filter,
    actions: s.actions,
  }));
  // 날짜별 옷에 이을 상품은 위의 검색과 상관없이 모두 보여 준다.
  const choices = useAdminCatalog((s) =>
    s.list.load({
      filter: { search: "", status: "active" },
      pageable: { page: 1, limit: 100 },
    }),
  ).data.items;
  const [section, setSection] = useState(0);
  function updateCollection(
    index: number,
    value: Partial<StorefrontInput["collections"][number]>,
  ) {
    setDraft((old) => ({
      ...old,
      collections: old.collections.map((section, i) =>
        i === index ? { ...section, ...value } : section,
      ),
    }));
  }
  function move(index: number, offset: number) {
    setDraft((old) => {
      const collections = [...old.collections];
      const target = index + offset;
      if (target < 0 || target >= collections.length) return old;
      [collections[index], collections[target]] = [
        collections[target],
        collections[index],
      ];
      return { ...old, collections };
    });
  }
  return (
    <AdminPage width="4xl">
      <AdminSection title="날짜별 옷 · 진열">
        <fieldset disabled={settings.busy || media.busy} className="space-y-6">
          <LookFields
            looks={draft.banners}
            products={choices}
            onChange={(banners) => setDraft((old) => ({ ...old, banners }))}
          />
          <Button
            variant="outline"
            disabled={draft.collections.length >= 24}
            onClick={() => {
              setSection(draft.collections.length);
              setDraft({
                ...draft,
                collections: [
                  ...draft.collections,
                  { title: "", productIds: [] },
                ],
              });
            }}
          >
            상품 진열 추가
          </Button>
          {draft.collections.map((collection, index) => (
            <section
              key={index}
              className="space-y-3 rounded-card border border-border p-4"
            >
              <TextField label={`진열 ${index + 1} 제목`} required>
                <Input
                  value={collection.title}
                  onChange={(event) =>
                    updateCollection(index, { title: event.target.value })
                  }
                />
              </TextField>
              <p>{collection.productIds.length}개 선택 · 선택한 순서로 노출</p>
              {collection.image ? (
                <div className="flex items-end gap-3">
                  <img
                    src={collection.image.thumb ?? collection.image.url}
                    width={collection.image.width}
                    height={collection.image.height}
                    alt={`진열 ${index + 1} 사진`}
                    className="h-28 w-auto rounded-control"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      updateCollection(index, { image: undefined })
                    }
                  >
                    사진 제거
                  </Button>
                </div>
              ) : null}
              <ImageField
                label={collection.image ? "사진 바꾸기" : "큰 사진"}
                helperText="상품 옆에 크게 놓입니다. 비우면 상품만 나옵니다."
                onImage={(image) => updateCollection(index, { image })}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  aria-pressed={section === index}
                  onClick={() => setSection(index)}
                >
                  상품 선택
                </Button>
                <Button
                  disabled={index === 0}
                  onClick={() => {
                    move(index, -1);
                    setSection(index - 1);
                  }}
                >
                  위로
                </Button>
                <Button
                  disabled={index === draft.collections.length - 1}
                  onClick={() => {
                    move(index, 1);
                    setSection(index + 1);
                  }}
                >
                  아래로
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setDraft({
                      ...draft,
                      collections: draft.collections.filter(
                        (_, i) => i !== index,
                      ),
                    });
                    setSection(0);
                  }}
                >
                  삭제
                </Button>
                <Button
                  variant="outline"
                  onClick={() => updateCollection(index, { productIds: [] })}
                >
                  선택 초기화
                </Button>
              </div>
            </section>
          ))}
          {draft.collections[section] && (
            <section className="space-y-3">
              <h3 className="text-title-md">진열 {section + 1} 상품 선택</h3>
              <Input
                aria-label="진열 상품 검색"
                value={catalog.filter.search}
                placeholder="상품명 검색"
                onChange={(event) =>
                  catalog.actions.setFilter({ search: event.target.value })
                }
              />
              {catalog.list.isError && (
                <Alert tone="destructive">상품을 불러오지 못했습니다.</Alert>
              )}
              {catalog.list.data.items.map((product) => (
                <label
                  key={product.id}
                  className="flex items-center gap-3 py-2"
                >
                  <Checkbox
                    checked={draft.collections[section].productIds.includes(
                      product.id,
                    )}
                    onCheckedChange={(checked) =>
                      setDraft({
                        ...draft,
                        collections: draft.collections.map((item, i) =>
                          i === section
                            ? {
                                ...item,
                                productIds: checked
                                  ? [
                                      ...new Set([
                                        ...item.productIds,
                                        product.id,
                                      ]),
                                    ]
                                  : item.productIds.filter(
                                      (id) => id !== product.id,
                                    ),
                              }
                            : item,
                        ),
                      })
                    }
                  />
                  {product.name}
                  <span className="text-caption text-muted-foreground">
                    {product.statusLabel}
                  </span>
                </label>
              ))}
              <Pager
                page={catalog.list.data.page}
                totalPages={catalog.list.data.totalPages}
                onChange={(page) => catalog.actions.setPage(page)}
              />
            </section>
          )}
          <CreatorFields
            creator={draft.creator ?? creatorSchema.parse({})}
            onChange={(creator) => setDraft((old) => ({ ...old, creator }))}
          />
          <Button onClick={() => void settings.actions.save(draft)}>
            홈 콘텐츠 저장
          </Button>
        </fieldset>
        {settings.busy || media.busy ? <p role="status">저장 중…</p> : null}
        {settings.error || media.error ? (
          <Alert tone="destructive">{settings.error || media.error}</Alert>
        ) : null}
      </AdminSection>
    </AdminPage>
  );
}
