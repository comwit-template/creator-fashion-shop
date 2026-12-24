import { z } from "zod";
import type { ImageAsset } from "@/lib/image";
import {
  imageSchema,
  entityId,
  type ProductView,
  type CategoryView,
} from "@/lib/commerce";
// Keep links inside this shop; reject protocol-relative and script URLs.
export const storefrontHref = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) => /^\/(?!\/)/.test(value) && !/[\\\u0000-\u0020]/.test(value),
    "쇼핑몰 내부 주소를 입력해주세요.",
  );
export const creatorSchema = z.object({
  name: z.string().trim().max(40).default(""),
  /** 큰 글씨로 나오는 한 문장. */
  headline: z.string().trim().max(80).default(""),
  text: z.string().trim().max(2000).default(""),
  image: imageSchema.optional(),
  /** 휴대폰에서 대신 나오는 세로 사진(4:5). 비우면 큰 사진을 잘라 쓴다. */
  phoneImage: imageSchema.optional(),
  /** 소개 화면에 이어지는 두 번째 사진. */
  second: imageSchema.optional(),
  links: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(30),
        url: z
          .string()
          .trim()
          .max(300)
          .regex(
            /^https:\/\/[^\s\\]+$/,
            "https:// 로 시작하는 주소를 적어 주세요.",
          ),
      }),
    )
    .max(8)
    .default([]),
});
export type Creator = z.infer<typeof creatorSchema>;
export const storefrontSchema = z.object({
  /** 날짜마다 거울 앞에서 찍은 사진. 홈 맨 위와 날짜별 옷 화면에 최근 날짜부터 나온다. */
  banners: z
    .array(
      z.object({
        image: imageSchema,
        alt: z.string().trim().min(1).max(160),
        href: storefrontHref,
        enabled: z.boolean(),
        /** 휴대폰에서 대신 나오는 세로 사진(4:5). 비우면 큰 사진을 잘라 쓴다. */
        phoneImage: imageSchema.optional(),
        /** 입은 날. 한국 날짜 'YYYY-MM-DD'. 큰 숫자로 나온다. */
        day: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/, "입은 날을 정해 주세요.")
          .optional(),
        /** 날짜 아래에 적는 한 줄. */
        text: z.string().trim().max(120).optional(),
        /** 그날 입은 옷. 사진 옆에 값과 함께 나온다. */
        productIds: z.array(entityId).max(6).optional(),
      }),
    )
    .max(120)
    .default([]),
  collections: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(80),
        productIds: z.array(entityId).max(24),
        /** 상품과 함께 놓는 큰 사진. 비우면 상품만 나온다. */
        image: imageSchema.optional(),
      }),
    )
    .max(24)
    .default([]),
  /** 운영하는 사람 소개. 소개 화면에 나온다. */
  creator: creatorSchema.optional(),
});
export type StorefrontInput = z.infer<typeof storefrontSchema>;
/** 거울 옆에 적는 상품의 이름, 값, 사진. */
export type ProductLink = Pick<
  ProductView,
  "id" | "name" | "priceLabel" | "images"
> & { sponsored: boolean };
export const productLink = ({
  id,
  name,
  priceLabel,
  images,
  detail,
}: ProductView): ProductLink => ({
  id,
  name,
  priceLabel,
  images: images.slice(0, 1),
  sponsored: Boolean(detail.sponsor),
});
export type Look = Omit<StorefrontInput["banners"][number], "productIds"> & {
  products: ProductLink[];
};
/** 최근에 입은 날부터. 날짜를 적지 않은 사진은 뒤에 관리자 순서대로 둔다. */
export const byDay = <T extends { day?: string }>(looks: T[]): T[] =>
  looks.toSorted((a, b) => (b.day ?? "").localeCompare(a.day ?? ""));
export type StorefrontView = {
  name: string;
  /** 날짜별 옷. 최근 날짜부터다. */
  banners: Look[];
  collections: {
    title: string;
    image?: ImageAsset;
    products: ProductView[];
  }[];
  categories: CategoryView[];
  creator: Creator | null;
  /** 바로 보내는 상품 가운데 최근에 올린 것. 관리자가 진열을 만들지 않았을 때 거울 아래에 놓인다. */
  latest: ProductView[];
  /** 예약 판매와 투표하는 상품. 주문받는 것부터 먼저 닫히는 순서다. */
  preorders: ProductView[];
  asOf: number;
};
export const emptyStorefront = (): StorefrontInput => ({
  banners: [],
  collections: [],
});
