import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CloudOff, RefreshCw } from "lucide-react";
import { offlineScores } from "../helpers/offlineScores";
import { useOfflineScores } from "../helpers/useOfflineScores";
import type { ScorecardDetail } from "../helpers/scoring";
import { toast } from "../helpers/toast";
import styles from "./OfflineScoreSync.module.css";

/** Mounted once: sends taps that are waiting on this phone, and shows a notice when there's no signal. */
export function OfflineScoreSync() {
  const queryClient = useQueryClient();
  const { queue, offline, blocked, sending } = useOfflineScores();

  useEffect(() => {
    offlineScores.configure({
      onSaved: (detail) => {
        const key = ["scorecard", detail.scorecard.id];
        const current = queryClient.getQueryData<ScorecardDetail>(key);
        if (current && new Date(current.scorecard.updatedAt) > new Date(detail.scorecard.updatedAt)) return;
        queryClient.setQueryData(key, detail);
      },
      onRejected: (_entry, message) => toast.error("A score could not be saved", { description: message }),
    });
    const online = () => offlineScores.setOffline(false);
    const lost = () => offlineScores.setOffline(true);
    const visible = () => document.visibilityState === "visible" && void offlineScores.flush();
    window.addEventListener("online", online);
    window.addEventListener("offline", lost);
    document.addEventListener("visibilitychange", visible);
    void offlineScores.flush();
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("offline", lost);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [queryClient]);

  // While taps are waiting, keep trying every few seconds (phones don't always report the signal coming back).
  useEffect(() => {
    if (queue.length === 0) return;
    const timer = window.setInterval(() => void offlineScores.flush(), 8000);
    return () => window.clearInterval(timer);
  }, [queue.length]);

  if (!offline && !(blocked && queue.length)) return null;
  const waiting = queue.length;
  return (
    <div className={`${styles.notice} ${offline ? "" : styles.blocked}`} role="status" aria-live="polite">
      {offline ? <CloudOff size={15} /> : <RefreshCw size={15} className={sending ? styles.spin : ""} />}
      <span>
        {offline
          ? waiting
            ? `No signal · ${waiting} ${waiting === 1 ? "score" : "scores"} kept on this phone, sending when it's back`
            : "No signal · keep scoring, taps are kept and sent later"
          : `${waiting} ${waiting === 1 ? "score" : "scores"} waiting · ${blocked}`}
      </span>
    </div>
  );
}
