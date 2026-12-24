import { z } from "zod";

/** 다음 옷 투표 한 장. `choice` 는 '색/길이' 다(`choiceKey`). */
export const voteSchema = z.object({
  productId: z.string().min(1).max(100),
  choice: z.string().min(3).max(121),
});
export type VoteInput = z.input<typeof voteSchema>;
