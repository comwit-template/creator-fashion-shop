import type { VoteInput } from "@/lib/commerce";
export type { VoteInput };
export interface VotesAPI {
  /** 상품 id 마다 이 손님이 고른 '색/길이'. 로그인하지 않았으면 비어 있다. */
  mine(): Promise<Record<string, string>>;
  /** 한 상품에 한 번만 고를 수 있다. */
  cast(input: VoteInput): Promise<void>;
}
