import { action } from "@comwit/state";
import { mutate } from "@/lib/commerce-state";
import type { VoteInput } from "@/services/app/api/votes";
import { domain as catalog } from "../../catalog/model";
import { votes as api } from "../../source";
import { votes } from "../model";
import type { VotesActions } from "../types";
export const manageActions = action<VotesActions>(({ state }) => {
  class ManageActions {
    private model = state(votes);
    private catalog = state(catalog);
    async cast(input: VoteInput) {
      let done = false;
      await mutate(this.model, async () => {
        await api.cast(input);
        done = true;
        await this.model.mine.refetch();
        // 방금 넣은 표까지 센 수를 보여 준다.
        await this.catalog.home.refetch();
      });
      return done;
    }
  }
  return new ManageActions();
});
