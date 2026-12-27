import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { MoreVertical, Pencil, Printer, Trash2, UserX } from "lucide-react";
import { TopBar } from "../components/TopBar";
import { Button } from "../components/Button";
import { Skeleton } from "../components/Skeleton";
import { ScoreSection } from "../components/ScoreSection";
import { DriverFormDialog } from "../components/DriverFormDialog";
import { PrintSidesDialog } from "../components/PrintSidesDialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../components/Dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../components/DropdownMenu";
import { useScorecard } from "../helpers/useScorecard";
import { useScorecardMutations } from "../helpers/useScorecardMutations";
import { applyScoreChange } from "../helpers/applyScoreChange";
import { offlineScores } from "../helpers/offlineScores";
import { useOfflineScores } from "../helpers/useOfflineScores";
import { scoring } from "../helpers/scoring";
import { printSheets } from "../helpers/printSheets";
import { toast } from "../helpers/toast";
import type { ScoreChange } from "../endpoints/competitors/score_POST.schema";
import styles from "./event.$eventId.driver.$driverId.module.css";

export default function DriverScoreSheetPage() {
  const { eventId = "", driverId = "" } = useParams();
  const navigate = useNavigate();
  const { data, isPending, error, refetch } = useScorecard(eventId);
  const { updateCompetitor, deleteCompetitor } = useScorecardMutations(eventId);
  const sync = useOfflineScores();
  // Taps kept on this phone that the server hasn't confirmed yet (no signal, or still sending).
  const pending = useMemo(() => sync.queue.filter((entry) => entry.competitorId === driverId), [sync.queue, driverId]);
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [printing, setPrinting] = useState(false);

  const card = data?.scorecard;
  const competitors = data?.competitors ?? [];
  const saved = competitors.find((item) => item.id === driverId);

  // Taps not yet confirmed by the server are shown on top of the saved scores, in the order they were made.
  const competitor = useMemo(() => {
    if (!card || !saved) return saved;
    return pending.reduce((current, entry) => applyScoreChange(card, current, entry.change), saved);
  }, [card, saved, pending]);

  const placement = useMemo(() => {
    if (!card || !competitor) return null;
    const others = competitors.map((item) => (item.id === competitor.id ? competitor : item));
    const order = scoring.ranked(card, others);
    return { rank: order.findIndex((item) => item.id === competitor.id) + 1, of: order.length };
  }, [card, competitor, competitors]);

  const send = (change: ScoreChange) => offlineScores.enqueue(eventId, driverId, change);

  const label = card?.competitorLabel || "Driver";
  const backTo = `/event/${eventId}`;

  // Prints what this screen shows, including taps still kept on the phone.
  const printSheet = (doubleSided: boolean) => {
    setPrinting(false);
    if (!card || !competitor) return;
    const shown = competitor;
    const detail = { scorecard: card, competitors: competitors.map((item) => (item.id === shown.id ? shown : item)) };
    setTimeout(() => printSheets.sheets(detail, doubleSided, [shown.id]), 150);
  };

  if (error) {
    return (
      <div className={styles.page}>
        <TopBar backTo={backTo} title="Score sheet" />
        <main className={styles.main}>
          <div className={styles.problem}>
            <p>{error.message}</p>
            <Button variant="outline" onClick={() => refetch()}>Try again</Button>
          </div>
        </main>
      </div>
    );
  }

  if (!isPending && card && !saved) {
    return (
      <div className={styles.page}>
        <TopBar backTo={backTo} backLabel="Back to the list" eyebrow={card.title} title="Score sheet" />
        <main className={styles.main}>
          <div className={styles.problem}>
            <UserX size={28} />
            <p>This {label.toLowerCase()} was removed from the event.</p>
            <Button variant="outline" onClick={() => navigate(backTo)}>Back to the list</Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <title>{competitor && card ? `${competitor.name} · ${card.title}` : "Score sheet"}</title>
      <TopBar
        backTo={backTo}
        backLabel="Back to the list"
        eyebrow={card?.title ?? "Loading"}
        title={competitor?.name ?? "…"}
        actions={
          competitor ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-lg" className={styles.menuButton} aria-label={`More for ${competitor.name}`}>
                  <MoreVertical size={20} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setEditing(true)}>
                  <Pencil size={16} /> Edit name and details
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setPrinting(true)}>
                  <Printer size={16} /> Print score sheet
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setRemoving(true)} className={styles.dangerItem}>
                  <Trash2 size={16} /> Remove {label.toLowerCase()}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null
        }
      />

      <main className={styles.main}>
        {isPending || !card || !competitor ? (
          <>
            <Skeleton className={styles.skeletonInfo} />
            <Skeleton className={styles.skeletonSection} />
            <Skeleton className={styles.skeletonSection} />
          </>
        ) : (
          <>
            {card.fields.length ? (
              <button type="button" className={styles.info} onClick={() => setEditing(true)} aria-label="Edit details">
                {card.fields.map((field) => (
                  <span key={field.id} className={styles.infoItem}>
                    <span className={styles.infoLabel}>{field.name}</span>
                    <span className={styles.infoValue}>{competitor.info[field.id] || "—"}</span>
                  </span>
                ))}
              </button>
            ) : null}

            {card.instructions ? <p className={styles.instructions}>{card.instructions}</p> : null}

            {card.categories.map((category) => (
              <ScoreSection key={category.id} card={card} category={category} competitor={competitor} onChange={send} />
            ))}
          </>
        )}
      </main>

      {card && competitor ? (
        <div className={styles.totalBar}>
          <div className={styles.totalInner}>
            <div className={styles.rankBlock}>
              <span className={styles.totalLabel}>Rank</span>
              <strong className={styles.rankValue}>
                {placement ? `#${placement.rank}` : "—"}
                <small> of {placement?.of ?? 0}</small>
              </strong>
            </div>
            <div className={styles.saveState} aria-live="polite">
              {pending.length ? (sync.offline ? `No signal · ${pending.length} kept on phone` : "Saving…") : "Saved"}
            </div>
            <div className={styles.totalBlock}>
              <span className={styles.totalLabel}>
                Overall{card.startingScore ? ` · starts at ${scoring.formatScore(card.startingScore)}` : ""}
              </span>
              <strong className={styles.totalValue}>
                {scoring.formatScore(scoring.total(card, competitor))}
                {card.pointUnit ? <small> {card.pointUnit}</small> : null}
              </strong>
            </div>
          </div>
        </div>
      ) : null}

      {card && competitor ? (
        <DriverFormDialog
          open={editing}
          onOpenChange={setEditing}
          card={card}
          competitors={competitors}
          editing={saved}
          saving={updateCompetitor.isPending}
          onSubmit={(values) =>
            updateCompetitor.mutate(
              { competitorId: competitor.id, ...values },
              { onSuccess: () => setEditing(false), onError: (err) => toast.error(err.message) },
            )
          }
        />
      ) : null}

      <PrintSidesDialog
        open={printing}
        onOpenChange={setPrinting}
        title="Print score sheet"
        manySheets={false}
        onPick={printSheet}
      />

      <Dialog open={removing} onOpenChange={setRemoving}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove {competitor?.name}?</DialogTitle>
            <DialogDescription>
              Their scores are deleted from every phone. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" size="lg" onClick={() => setRemoving(false)}>Keep</Button>
            <Button
              variant="destructive"
              size="lg"
              disabled={deleteCompetitor.isPending}
              onClick={() =>
                deleteCompetitor.mutate(driverId, {
                  onSuccess: () => {
                    setRemoving(false);
                    navigate(backTo);
                  },
                  onError: (err) => toast.error(err.message),
                })
              }
            >
              {deleteCompetitor.isPending ? "Removing…" : `Remove ${label.toLowerCase()}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}