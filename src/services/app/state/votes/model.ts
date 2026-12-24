import { model, query } from "@comwit/state";
import { votes as api } from "../source";
import type { VotesState } from "./types";
export const votes = model<VotesState>({
  mine: query<Record<string, string>, string>({
    initialData: {},
    queryFn: () => api.mine(),
  }),
  isSaving: false,
  error: null,
});
