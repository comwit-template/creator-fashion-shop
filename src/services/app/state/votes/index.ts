"use client";
export * from "./types";
import { create } from "@comwit/state";
import { votes } from "./model";
import { manageActions } from "./actions/manage";
import type { VotesState, VotesActions } from "./types";
export const useVotes = create<VotesState, VotesActions>(votes, {
  actions: [manageActions],
});
