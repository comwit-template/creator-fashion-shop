/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import Home from "@/services/app/page/home";
import TopLevelLayout from "@/app/(app)/(top-level)/layout";
import { product, sampleStore } from "../fixtures";
const meta = {
  title: "쇼핑몰/홈",
  parameters: { nextjs: { navigation: { pathname: "/" } } },
  render: () => (
    <TopLevelLayout>
      <Home />
    </TopLevelLayout>
  ),
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Sample: Story = {
  name: "견본 상점",
  parameters: { apiMock: { data: sampleStore } },
};
export const ProductsOnly: Story = { name: "배너 없음 · 실제 상품" };
export const ManagedCollection: Story = {
  name: "관리자 진열",
  parameters: {
    apiMock: {
      data: {
        storefront: {
          banners: [],
          collections: [
            { title: "관리자가 등록한 진열", productIds: [product.id] },
          ],
        },
      },
    },
  },
};
export const Empty: Story = {
  name: "등록 콘텐츠 없음",
  parameters: { apiMock: { mode: "empty" } },
};
export const Loading: Story = {
  name: "불러오는 중",
  parameters: { apiMock: { mode: "loading" } },
};

function exampleBanner(alt: string, color: string, href: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 400"><rect width="1200" height="400" fill="${color}"/><text x="600" y="225" fill="white" text-anchor="middle" font-size="72">${alt}</text></svg>`;
  return {
    alt,
    href,
    enabled: true,
    image: {
      url: "data:image/svg+xml," + encodeURIComponent(svg),
      width: 1200,
      height: 400,
    },
  };
}
export const ManagedBanners: Story = {
  name: "관리자 날짜별 옷과 노출",
  parameters: {
    apiMock: {
      data: {
        storefront: {
          banners: [
            {
              ...exampleBanner("첫 배너", "#354a63", "/products"),
              day: "2027-03-04",
              productIds: [product.id],
            },
            {
              ...exampleBanner("비공개 배너", "#323232", "/products"),
              enabled: false,
            },
            {
              ...exampleBanner(
                "두 번째 배너",
                "#455749",
                "/products/" + product.id,
              ),
              day: "2027-03-02",
              productIds: [],
            },
          ],
          collections: [],
        },
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const region = within(
      await canvas.findByRole("region", { name: "날짜별 코디" }),
    );
    await expect(region.queryByAltText("비공개 배너")).toBeNull();
    await expect(region.getByRole("img", { name: "첫 배너" })).toBeVisible();
    await expect(
      region.getByRole("link", { name: new RegExp(product.name) }),
    ).toHaveAttribute("href", "/products/" + product.id);
    // 최근 날짜가 먼저 나오고, 날짜를 누르면 그날 사진과 옷으로 바뀐다.
    await userEvent.click(region.getByRole("button", { name: /3월 2일/ }));
    await expect(
      region.getByRole("img", { name: "두 번째 배너" }),
    ).toBeVisible();
    await expect(
      region.queryByRole("link", { name: new RegExp(product.name) }),
    ).toBeNull();
  },
};
