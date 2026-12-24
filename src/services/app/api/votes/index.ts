import { resolveActions } from "@/lib/utils";
export * from "./types";
import { mine } from "./actions/mine";
import { cast } from "./actions/cast";
export const votes = resolveActions({ mine, cast });
