"use server";
import { createAction } from "@/lib/utils";
import type * as Types from "../types";
import * as input from "@/lib/commerce";
import { commerceAction } from "@/server/commerce";
import { voteRepository } from "@/server/repository";
import { requireCustomer } from "@/server/auth";
async function _cast(vote: Types.VoteInput): Promise<void> {
  return commerceAction(async () => {
    const actor = await requireCustomer();
    const parsed = input.voteSchema.parse(vote);
    input.entityId.parse(parsed.productId);
    await voteRepository.cast(parsed, actor.id);
  });
}
export const cast = createAction(_cast);
