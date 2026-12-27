import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowDown, ArrowUp, Info, Lock, Plus, Trash2 } from "lucide-react";
import { EditOnComputer } from "../components/EditOnComputer";
import { useIsDesktop } from "../helpers/useIsDesktop";
import { TopBar } from "../components/TopBar";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Textarea } from "../components/Textarea";
import { Skeleton } from "../components/Skeleton";
import { NumberInput } from "../components/NumberInput";
import { SectionEditor } from "../components/SectionEditor";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/Select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../components/Dialog";
import { useScorecard } from "../helpers/useScorecard";
import { useScorecardMutations } from "../helpers/useScorecardMutations";
import { layoutSchema } from "../endpoints/scorecards/update_POST.schema";
import { newLayoutId } from "../helpers/newLayoutId";
import { scoring, type Category, type Competitor, type InfoField, type ScorecardLayout } from "../helpers/scoring";
import { toast } from "../helpers/toast";
import styles from "./event.$eventId.edit.module.css";

type Draft = {
  title: string;
  competitorLabel: string;
  scoringMode: ScorecardLayout["scoringMode"];
  scoreEntryMode: ScorecardLayout["scoreEntryMode"];
  startingScore: number;
  pointUnit: string | null;
  instructions: string;
  fields: InfoField[];
  categories: Category[];
};

function toDraft(card: ScorecardLayout): Draft {
  return structuredClone({
    title: card.title,
    competitorLabel: card.competitorLabel,
    scoringMode: card.scoringMode,
    scoreEntryMode: card.scoreEntryMode,
    startingScore: card.startingScore,
    pointUnit: card.pointUnit,
    instructions: card.instructions,
    fields: card.fields,
    categories: card.categories,
  });
}

function move<T>(list: T[], index: number, by: number): T[] {
  const target = index + by;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** What a save would take away from drivers who are already scored. */
function scoredLosses(card: ScorecardLayout, draft: Draft, competitors: Competitor[]) {
  const reasons: string[] = [];
  const affected = new Set<string>();
  const hasMarks = (competitor: Competitor, category: Category, itemIds?: Set<string>, partIds?: Set<string>) => {
    const checks = competitor.checklistChecks?.[category.id] ?? {};
    const ticked = Object.entries(checks).some(([id, on]) => on && (!itemIds || itemIds.has(id)));
    const typed = scoring
      .partsFor(category)
      .some((part) => (!partIds || partIds.has(part.id)) && competitor.scores?.[part.id] !== undefined && competitor.scores?.[part.id] !== "");
    const checkedOff = !itemIds && !partIds && Boolean(competitor.checks?.[category.id]);
    return (card.scoreEntryMode === "checkoffs" ? ticked || checkedOff : typed);
  };

  if (draft.scoreEntryMode !== card.scoreEntryMode) {
    const scored = competitors.filter((competitor) => card.categories.some((category) => hasMarks(competitor, category)));
    if (scored.length) {
      scored.forEach((competitor) => affected.add(competitor.id));
      reasons.push(`Scores switch from ${card.scoreEntryMode === "checkoffs" ? "check boxes" : "typed scores"} to ${draft.scoreEntryMode === "checkoffs" ? "check boxes" : "typed scores"}. What was already scored stops counting (it comes back if you switch back).`);
    }
  } else {
    for (const category of card.categories) {
      const kept = draft.categories.find((entry) => entry.id === category.id);
      if (!kept) {
        const hit = competitors.filter((competitor) => hasMarks(competitor, category));
        if (hit.length) {
          hit.forEach((competitor) => affected.add(competitor.id));
          reasons.push(`"${category.name}" is removed. ${hit.length} scored ${hit.length === 1 ? "driver has" : "drivers have"} marks in it.`);
        }
        continue;
      }
      if (card.scoreEntryMode === "checkoffs") {
        const keptIds = new Set(scoring.checklistItems(kept).map((item) => item.id));
        const gone = new Set(scoring.checklistItems(category).map((item) => item.id).filter((id) => !keptIds.has(id)));
        if (!gone.size) continue;
        const hit = competitors.filter((competitor) => hasMarks(competitor, category, gone));
        if (hit.length) {
          hit.forEach((competitor) => affected.add(competitor.id));
          reasons.push(`${gone.size} ${gone.size === 1 ? "box is" : "boxes are"} removed from "${kept.name}". ${hit.length} ${hit.length === 1 ? "driver had it" : "drivers had them"} checked.`);
        }
      } else {
        const keptIds = new Set(scoring.partsFor(kept).map((part) => part.id));
        const gone = new Set(scoring.partsFor(category).map((part) => part.id).filter((id) => !keptIds.has(id)));
        if (!gone.size) continue;
        const hit = competitors.filter((competitor) => hasMarks(competitor, category, undefined, gone));
        if (hit.length) {
          hit.forEach((competitor) => affected.add(competitor.id));
          reasons.push(`A score box is removed from "${kept.name}". ${hit.length} ${hit.length === 1 ? "driver has" : "drivers have"} a score in it.`);
        }
      }
    }
  }
  return { reasons, affected: affected.size };
}

// A fresh editor per event, so a draft can never carry over to (and be saved onto) another layout.
export default function EditLayoutPage() {
  const { eventId = "" } = useParams();
  // Layouts are edited on a computer; phones and tablets get a short note instead.
  const isDesktop = useIsDesktop();
  if (!isDesktop) return <EditOnComputer />;
  return <LayoutEditor key={eventId} eventId={eventId} />;
}

function LayoutEditor({ eventId }: { eventId: string }) {
  const { data, isPending, error, refetch } = useScorecard(eventId);
  const { updateLayout } = useScorecardMutations(eventId);
  const card = data?.scorecard;
  const competitors = data?.competitors ?? [];

  const [baseline, setBaseline] = useState<{ version: number; draft: Draft } | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const [confirming, setConfirming] = useState<{ reasons: string[]; affected: number } | null>(null);

  const dirty = Boolean(draft && baseline && JSON.stringify(draft) !== JSON.stringify(baseline.draft));

  // Start from the saved layout, and follow other judges' saves while nothing here is unsaved.
  useEffect(() => {
    if (!card) return;
    if (!baseline || (!dirty && card.layoutVersion !== baseline.version)) {
      const fresh = toDraft(card);
      setBaseline({ version: card.layoutVersion, draft: fresh });
      setDraft(structuredClone(fresh));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card?.layoutVersion, card?.id]);

  const savedElsewhere = Boolean(card && baseline && dirty && card.layoutVersion !== baseline.version);
  const backTo = card?.isTemplate ? "/" : `/event/${eventId}`;
  const label = (draft?.competitorLabel || "Driver").toLowerCase();

  const losses = useMemo(
    () => (card && draft ? scoredLosses(card, draft, competitors) : { reasons: [], affected: 0 }),
    [card, draft, competitors],
  );

  const set = (patch: Partial<Draft>) => setDraft((current) => (current ? { ...current, ...patch } : current));
  const setCategories = (categories: Category[]) => set({ categories });
  const setFields = (fields: InfoField[]) => set({ fields });

  const save = () => {
    if (!draft || !baseline || !card) return;
    const parsed = layoutSchema.safeParse(draft);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Something on this layout is not filled in.");
      return;
    }
    updateLayout.mutate(
      { id: card.id, expectedVersion: baseline.version, layout: parsed.data },
      {
        onSuccess: (detail) => {
          const fresh = toDraft(detail.scorecard);
          setBaseline({ version: detail.scorecard.layoutVersion, draft: fresh });
          setDraft(structuredClone(fresh));
          setNewIds(new Set());
          setConfirming(null);
          toast.success("Layout saved. Every phone has it now.");
        },
        onError: (err) => {
          setConfirming(null);
          toast.error(err.message);
        },
      },
    );
  };

  const requestSave = () => (losses.reasons.length ? setConfirming(losses) : save());

  const discard = () => {
    if (!card) return;
    const fresh = toDraft(card);
    setBaseline({ version: card.layoutVersion, draft: fresh });
    setDraft(structuredClone(fresh));
    setNewIds(new Set());
  };

  const addSection = () => {
    if (!draft) return;
    const id = newLayoutId();
    const section: Category =
      draft.scoreEntryMode === "checkoffs"
        ? { id, name: "", presetPoints: 5, checklistGroups: [{ id: newLayoutId(), name: "", items: [{ id: newLayoutId(), name: "", points: null }] }] }
        : { id, name: "", max: 10, parts: [{ id: newLayoutId(), name: "Score", max: 10 }] };
    setNewIds((current) => new Set(current).add(id));
    setCategories([...draft.categories, section]);
  };

  if (error) {
    return (
      <div className={styles.page}>
        <TopBar backTo="/" backLabel="Back to events" title="Edit layout" />
        <main className={styles.main}>
          <div className={styles.problem}>
            <p>{error.message}</p>
            <Button variant="outline" onClick={() => refetch()}>Try again</Button>
          </div>
        </main>
      </div>
    );
  }

  // Started events are locked: only their drivers can change.
  if (card && !card.isTemplate) {
    return (
      <div className={styles.page}>
        <title>{`${card.title} | Rodeo Scorecard`}</title>
        <TopBar backTo={`/event/${eventId}`} backLabel="Back to drivers" eyebrow="Scorecard locked" title={card.title} />
        <main className={styles.main}>
          <div className={styles.problem}>
            <Lock size={26} className={styles.lockIcon} />
            <strong>This event has started</strong>
            <p>Its scorecard is locked so every driver is scored the same way. You can still add and remove drivers.</p>
            <p>To change the scorecard for future events, edit its layout on the Events screen on a computer.</p>
            <Button asChild variant="outline">
              <Link to={`/event/${eventId}`}>Back to drivers</Link>
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div
      className={styles.page}
      onClickCapture={(event) => {
        // Leaving with unsaved edits through the back arrow: ask first.
        const link = (event.target as HTMLElement).closest("header a");
        if (link && dirty && !window.confirm("Leave without saving your layout changes?")) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      <title>{card ? `Edit ${card.title} | Rodeo Scorecard` : "Edit layout | Rodeo Scorecard"}</title>
      <TopBar backTo={backTo} backLabel="Back without saving" eyebrow={card?.isTemplate ? "Edit layout" : "Edit event layout"} title={draft?.title || card?.title || "…"} />

      <main className={styles.main}>
        {isPending || !card || !draft ? (
          <>
            <Skeleton className={styles.skeletonBlock} />
            <Skeleton className={styles.skeletonRow} />
            <Skeleton className={styles.skeletonRow} />
          </>
        ) : (
          <>
            {card.isTemplate ? (
              <p className={styles.note}>
                <Info size={16} /> This is a layout. Changes apply to new events started from it, not to events already running.
              </p>
            ) : competitors.length ? (
              <p className={styles.note}>
                <Info size={16} /> {competitors.length} {competitors.length === 1 ? label : `${label}s`} already scored. Changing points updates their totals on every phone.
              </p>
            ) : null}
            {savedElsewhere ? (
              <p className={`${styles.note} ${styles.warn}`}>
                Another judge saved this layout while you were editing. Discard to see their version, or saving will be refused.
              </p>
            ) : null}

            <section className={styles.card} aria-labelledby="settings-title">
              <h2 id="settings-title" className={styles.cardTitle}>Event</h2>
              <label className={styles.field}>
                <span>Name</span>
                <Input value={draft.title} maxLength={120} onChange={(event) => set({ title: event.target.value })} />
              </label>
              <div className={styles.pair}>
                <label className={styles.field}>
                  <span>Who is scored</span>
                  <Input value={draft.competitorLabel} maxLength={40} placeholder="Driver" onChange={(event) => set({ competitorLabel: event.target.value })} />
                </label>
                <label className={styles.field}>
                  <span>Point unit <em>optional</em></span>
                  <Input value={draft.pointUnit ?? ""} maxLength={20} placeholder="pts" onChange={(event) => set({ pointUnit: event.target.value || null })} />
                </label>
              </div>
              <label className={styles.field}>
                <span>Winner</span>
                <Select value={draft.scoringMode} onValueChange={(value) => set({ scoringMode: value as Draft["scoringMode"] })}>
                  <SelectTrigger className={styles.tall}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="points">Highest total wins</SelectItem>
                    <SelectItem value="penalties">Lowest total wins (penalties)</SelectItem>
                  </SelectContent>
                </Select>
              </label>
              <label className={styles.field}>
                <span>How judges score</span>
                <Select value={draft.scoreEntryMode} onValueChange={(value) => set({ scoreEntryMode: value as Draft["scoreEntryMode"] })}>
                  <SelectTrigger className={styles.tall}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="checkoffs">Tap check boxes</SelectItem>
                    <SelectItem value="points">Type a score in each box</SelectItem>
                  </SelectContent>
                </Select>
              </label>
              <label className={styles.field}>
                <span>Starting points</span>
                <NumberInput className={styles.narrow} allowNegative value={draft.startingScore} onChange={(value) => set({ startingScore: value ?? 0 })} aria-label="Starting points" />
              </label>
              <label className={styles.field}>
                <span>Instructions for judges <em>optional</em></span>
                <Textarea rows={3} maxLength={2000} value={draft.instructions} placeholder="Shown at the top of the driver list" onChange={(event) => set({ instructions: event.target.value })} />
              </label>
            </section>

            <section className={styles.card} aria-labelledby="fields-title">
              <div className={styles.cardHead}>
                <h2 id="fields-title" className={styles.cardTitle}>Info fields</h2>
                <span className={styles.hint}>Asked when adding a {label}</span>
              </div>
              <ul className={styles.fieldList}>
                {draft.fields.map((field, index) => (
                  <li key={field.id} className={styles.fieldRow}>
                    <Input
                      value={field.name}
                      maxLength={60}
                      placeholder="e.g. Location"
                      aria-label="Info field name"
                      onChange={(event) => setFields(draft.fields.map((entry, i) => (i === index ? { ...entry, name: event.target.value } : entry)))}
                    />
                    <Button variant="ghost" size="icon-lg" aria-label={`Move ${field.name || "field"} up`} disabled={index === 0} onClick={() => setFields(move(draft.fields, index, -1))}>
                      <ArrowUp size={17} />
                    </Button>
                    <Button variant="ghost" size="icon-lg" aria-label={`Move ${field.name || "field"} down`} disabled={index === draft.fields.length - 1} onClick={() => setFields(move(draft.fields, index, 1))}>
                      <ArrowDown size={17} />
                    </Button>
                    <Button variant="ghost" size="icon-lg" className={styles.danger} aria-label={`Remove ${field.name || "field"}`} onClick={() => setFields(draft.fields.filter((_, i) => i !== index))}>
                      <Trash2 size={17} />
                    </Button>
                  </li>
                ))}
              </ul>
              <Button variant="ghost" className={styles.add} onClick={() => setFields([...draft.fields, { id: newLayoutId(), name: "" }])}>
                <Plus size={16} /> Add info field
              </Button>
              <p className={styles.small}>Fields named Truck, Unit or Vehicle, and Location, become filters on the driver list.</p>
            </section>

            <div className={styles.sectionsHead}>
              <h2 className={styles.cardTitle}>Sections</h2>
              <span className={styles.hint}>Tap one to edit it</span>
            </div>
            {draft.categories.map((category, index) => (
              <SectionEditor
                key={category.id}
                category={category}
                mode={draft.scoreEntryMode}
                index={index}
                count={draft.categories.length}
                pointUnit={draft.pointUnit}
                defaultOpen={newIds.has(category.id)}
                otherSections={draft.categories.filter((entry) => entry.id !== category.id && !entry.limitedBy).map(({ id, name }) => ({ id, name }))}
                onChange={(next) => setCategories(draft.categories.map((entry) => (entry.id === category.id ? next : entry)))}
                onMove={(by) => setCategories(move(draft.categories, index, by))}
                onRemove={() => setCategories(draft.categories.filter((entry) => entry.id !== category.id))}
              />
            ))}
            <Button variant="outline" size="lg" className={styles.addSection} onClick={addSection}>
              <Plus size={18} /> Add section
            </Button>
          </>
        )}
      </main>

      <div className={styles.dock}>
        <div className={styles.dockInner}>
          <span className={styles.status}>{dirty ? "Unsaved changes" : "Everything saved"}</span>
          <Button variant="outline" size="lg" disabled={!dirty || updateLayout.isPending} onClick={discard}>Discard</Button>
          <Button size="lg" disabled={!dirty || updateLayout.isPending} onClick={requestSave}>
            {updateLayout.isPending ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>

      <Dialog open={Boolean(confirming)} onOpenChange={(open) => !open && setConfirming(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change scores already given?</DialogTitle>
            <DialogDescription>
              {confirming?.affected} {confirming?.affected === 1 ? label : `${label}s`} will get a different total.
            </DialogDescription>
          </DialogHeader>
          <ul className={styles.reasons}>
            {confirming?.reasons.map((reason) => <li key={reason}>{reason}</li>)}
          </ul>
          <DialogFooter>
            <Button variant="outline" size="lg" onClick={() => setConfirming(null)}>Go back</Button>
            <Button variant="destructive" size="lg" onClick={save} disabled={updateLayout.isPending}>
              {updateLayout.isPending ? "Saving…" : "Save anyway"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}