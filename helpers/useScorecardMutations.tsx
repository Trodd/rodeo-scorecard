import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postAddCompetitor, type InputType as AddInput } from "../endpoints/competitors/add_POST.schema";
import { postUpdateCompetitor, type InputType as UpdateInput } from "../endpoints/competitors/update_POST.schema";
import { postDeleteCompetitor } from "../endpoints/competitors/delete_POST.schema";
import { postScore, type InputType as ScoreInput } from "../endpoints/competitors/score_POST.schema";
import { postCreateScorecard, type InputType as CreateInput } from "../endpoints/scorecards/create_POST.schema";
import { postDeleteScorecard, type InputType as DeleteInput } from "../endpoints/scorecards/delete_POST.schema";
import { postUpdateScorecard, type InputType as UpdateLayoutInput } from "../endpoints/scorecards/update_POST.schema";
import type { ScorecardDetail } from "./scoring";
import { scorecardListKey } from "./useScorecardList";

// The backend pushes fresh data to every phone after each change; the phone that
// made the change also stores the answer right away, in case its live connection is down.
export function useScorecardMutations(scorecardId?: string) {
  const queryClient = useQueryClient();
  // Answers can come back out of order when a judge taps quickly: never replace newer data with older.
  const store = (detail: ScorecardDetail) => {
    const key = ["scorecard", detail.scorecard.id];
    const current = queryClient.getQueryData<ScorecardDetail>(key);
    if (current && new Date(current.scorecard.updatedAt) > new Date(detail.scorecard.updatedAt)) return;
    queryClient.setQueryData(key, detail);
  };

  const addCompetitor = useMutation({
    mutationFn: (input: AddInput) => postAddCompetitor(input),
    onSuccess: (result) => store(result.detail),
  });
  const updateCompetitor = useMutation({
    mutationFn: (input: UpdateInput) => postUpdateCompetitor(input),
    onSuccess: store,
  });
  const deleteCompetitor = useMutation({
    mutationFn: (competitorId: string) => postDeleteCompetitor({ competitorId }),
    onSuccess: store,
  });
  const score = useMutation({
    mutationFn: (input: ScoreInput) => postScore(input),
    onSuccess: store,
  });
  const createScorecard = useMutation({
    mutationFn: (input: CreateInput) => postCreateScorecard(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: scorecardListKey }),
  });
  const deleteScorecard = useMutation({
    // An id deletes an event; { id, layout: true } deletes a layout.
    mutationFn: (input: string | DeleteInput) => postDeleteScorecard(typeof input === "string" ? { id: input } : input),
    onSuccess: (_result, input) => {
      queryClient.removeQueries({ queryKey: ["scorecard", typeof input === "string" ? input : input.id] });
      return queryClient.invalidateQueries({ queryKey: scorecardListKey });
    },
  });
  const updateLayout = useMutation({
    mutationFn: (input: UpdateLayoutInput) => postUpdateScorecard(input),
    onSuccess: (detail) => {
      queryClient.setQueryData(["scorecard", detail.scorecard.id], detail);
      return queryClient.invalidateQueries({ queryKey: scorecardListKey });
    },
  });

  return { scorecardId, addCompetitor, updateCompetitor, deleteCompetitor, score, createScorecard, deleteScorecard, updateLayout };
}