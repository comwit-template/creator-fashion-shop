import type { Metadata } from "next";
import Looks from "@/services/app/page/looks";

export const metadata: Metadata = {
  title: "날짜별 코디",
  description: "같은 거울 앞에서 날마다 찍은 옷과 그날 입은 상품이에요.",
};
export default function Page() {
  return <Looks />;
}
