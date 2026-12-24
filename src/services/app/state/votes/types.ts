import type { Query } from "@comwit/state";
import type { VoteInput } from "@/services/app/api/votes";
export type VotesState = {
  /** 인자는 손님 id. 로그인이 바뀌면 다시 읽는다. */
  mine: Query<Record<string, string>, string>;
  isSaving: boolean;
  error: string | null;
};
export type VotesActions = {
  /** 투표했으면 true. 실패하면 error 에 이유가 남는다. */
  cast(input: VoteInput): Promise<boolean>;
};
