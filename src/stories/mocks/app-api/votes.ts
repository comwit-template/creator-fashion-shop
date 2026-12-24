import { choiceKey } from "@/lib/commerce";
import type { VotesAPI } from "@/services/app/api/votes";
import { mockApi } from "../runtime";
export const votes = {
  mine: mockApi<VotesAPI["mine"]>((db) => db.votes),
  cast: mockApi<VotesAPI["cast"]>((db, { productId, choice }) => {
    db.votes[productId] = choice;
    const product = db.products.find(({ id }) => id === productId);
    const index = product?.detail.poll?.choices.findIndex(
      (entry) => choiceKey(entry) === choice,
    );
    if (product?.votes && index !== undefined) product.votes.counts[index] += 1;
  }),
} satisfies VotesAPI;
