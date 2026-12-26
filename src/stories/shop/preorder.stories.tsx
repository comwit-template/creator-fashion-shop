/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Suspense } from "react";
import { expect, userEvent, within } from "storybook/test";
import DetailLayout from "@/app/(app)/(detail)/layout";
import TopLevelLayout from "@/app/(app)/(top-level)/layout";
import { saleAt, type SaleState } from "@/lib/commerce";
import { DetailScreen } from "@/lib/components/ui/app-screen";
import About from "@/services/app/page/about";
import Cart from "@/services/app/page/cart";
import ProductDetail from "@/services/app/page/product-detail";
import Looks from "@/services/app/page/looks";
import Vote from "@/services/app/page/vote";
import { sampleStore } from "../fixtures";

const meta = {
  title: "쇼핑몰/투표와 예약",
  parameters: {
    nextjs: { appDirectory: true, navigation: { pathname: "/vote" } },
    apiMock: { data: sampleStore },
  },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const polled = sampleStore.products.find(({ detail }) => detail.poll)!;
export const Voting: Story = {
  name: "투표하기",
  render: () => (
    <TopLevelLayout>
      <Vote />
    </TopLevelLayout>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [first] = polled.detail.poll!.choices;
    const other = polled.detail.poll!.choices.find(
      ({ color, length }) => color !== first.color && length !== first.length,
    )!;
    await userEvent.click(
      await canvas.findByRole("button", { name: other.color }),
    );
    await userEvent.click(canvas.getByRole("button", { name: other.length }));
    await userEvent.click(canvas.getByRole("button", { name: /투표하기$/ }));
    await expect(
      await canvas.findByRole("button", { name: "투표 완료" }),
    ).toBeDisabled();
    await expect(
      canvas.getByRole("button", {
        name: `${other.color} ${other.length}, 1표`,
      }),
    ).toBeVisible();
  },
};
/** 마감 시각이 지난 투표. 가장 많이 뽑힌 조합만 남고 예약이 열린다. */
const day = 24 * 60 * 60 * 1000;
const decided = {
  ...polled,
  detail: {
    ...polled.detail,
    poll: {
      ...polled.detail.poll!,
      closesAt: new Date(polled.asOf - day).toISOString(),
    },
  },
  votes: { counts: polled.detail.poll!.choices.map(() => 0), leader: 1 },
  rounds: polled.rounds.map((round) => ({
    ...round,
    opensAt: new Date(polled.asOf - day).toISOString(),
  })),
};
const decidedStore = {
  ...sampleStore,
  products: sampleStore.products.map((item) =>
    item === polled ? decided : item,
  ),
};
export const Decided: Story = {
  name: "뽑힌 옷과 예약",
  parameters: { apiMock: { data: decidedStore } },
  render: () => (
    <TopLevelLayout>
      <Vote />
    </TopLevelLayout>
  ),
};
export const DecidedDetail: Story = {
  name: "뽑힌 옷 상세",
  parameters: { apiMock: { data: decidedStore } },
  render: () => <Detail product={decided} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const picked = decided.detail.poll.choices[1];
    await expect(
      await canvas.findByText(
        `투표로 정한 ${picked.color}, ${picked.length} 길이`,
      ),
    ).toBeVisible();
  },
};
export const Days: Story = {
  name: "날짜별 옷",
  render: () => (
    <TopLevelLayout>
      <Looks />
    </TopLevelLayout>
  ),
};
export const Artist: Story = {
  name: "소개",
  render: () => (
    <TopLevelLayout>
      <About />
    </TopLevelLayout>
  ),
};
const pick = (state: SaleState) =>
  sampleStore.products.find(
    (product) => saleAt(product.rounds, Date.now()).state === state,
  )!;
export const MixedCart: Story = {
  name: "바로 보내는 상품과 함께 담기",
  parameters: {
    apiMock: {
      data: {
        ...sampleStore,
        cart: {
          [pick("always").skus[0].id]: 1,
          [pick("open").skus[0].id]: 1,
        },
      },
    },
  },
  render: () => (
    <TopLevelLayout>
      <Cart />
    </TopLevelLayout>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("radio", { name: /한 번에 받기/ }),
    ).toBeChecked();
    await userEvent.click(canvas.getByRole("radio", { name: /나눠 받기/ }));
    await expect(
      await canvas.findByRole("heading", { name: "바로 발송" }),
    ).toBeVisible();
  },
};
function Detail({ product }: { product: { id: string } }) {
  return (
    <DetailLayout>
      <DetailScreen
        fallback="/products"
        title="상품"
        className="shop-product-screen"
      >
        <Suspense>
          <ProductDetail productId={product.id} />
        </Suspense>
      </DetailScreen>
    </DetailLayout>
  );
}
export const Open: Story = {
  name: "주문받는 상품",
  render: () => <Detail product={pick("open")} />,
};
/** 예약을 마감한 상품. 견본에는 없어서 일정을 앞으로 당겨 만든다. */
const open = pick("open");
const closed = {
  ...open,
  rounds: open.rounds.map((round) => ({
    ...round,
    closesAt: new Date(open.asOf - 1000).toISOString(),
  })),
};
export const Closed: Story = {
  name: "마감한 상품과 알림 신청",
  parameters: {
    apiMock: {
      data: {
        ...sampleStore,
        products: sampleStore.products.map((item) =>
          item === open ? closed : item,
        ),
      },
    },
  },
  render: () => <Detail product={closed} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("region", { name: "예약 판매 진행표" }),
    ).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "담고 장바구니 보기" }),
    ).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: /알림 신청$/ }));
    const form = within(document.body);
    await userEvent.type(
      await form.findByRole("textbox", { name: /휴대폰 번호/ }),
      "010-0000-0000",
    );
    await userEvent.click(form.getByRole("checkbox"));
    await userEvent.click(
      form.getByRole("button", { name: /알림 신청(하기| 체험)/ }),
    );
    await expect(await canvas.findByText("알림 신청 취소")).toBeVisible();
  },
};
export const Soon: Story = {
  name: "투표받는 옷 상세",
  render: () => <Detail product={polled} />,
};
