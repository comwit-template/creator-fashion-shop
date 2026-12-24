import type { Metadata } from "next";
import Vote from "@/services/app/page/vote";

export const metadata: Metadata = {
  title: "다음 옷 투표",
  description:
    "다음에 만들 옷의 색과 길이를 골라 주세요. 가장 많이 뽑힌 한 벌만 만들어요.",
};
export default function Page() {
  return <Vote />;
}
