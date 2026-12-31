import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { CalendarPlus, ChevronRight, KeyRound, LayoutTemplate, Lock, MoreVertical, PencilRuler, Plus, Settings, Trash2, Users } from "lucide-react";
import { DesktopOnly } from "../components/DesktopOnly";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postLock } from "../endpoints/auth/lock_POST.schema";
import { judgeSessionKey } from "../components/PinGate";
import { ChangePinDialog } from "../components/ChangePinDialog";
import { TopBar } from "../components/TopBar";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Skeleton } from "../components/Skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../components/Dialog";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "../components/Select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../components/DropdownMenu";
import { useThemeMode, type ThemeMode } from "../helpers/themeMode";
import { useScorecardList } from "../helpers/useScorecardList";
import { useScorecardMutations } from "../helpers/useScorecardMutations";
import type { ScorecardSummary } from "../endpoints/scorecards/list_GET.schema";
import { EMPTY_LAYOUT_ID } from "../endpoints/scorecards/create_POST.schema";
import { toast } from "../helpers/toast";
import styles from "./_index.module.css";

function updatedLabel(iso: string) {
  const date = new Date(iso);
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function EventsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const theme = useThemeMode();
  const setTheme = (mode: ThemeMode) => {
    if (mode === "dark") theme.switchToDarkMode();
    else if (mode === "auto") theme.switchToAutoMode();
    else theme.switchToLightMode();
  };
  const lock = useMutation({
    mutationFn: () => postLock(),
    onSuccess: () => {
      queryClient.setQueryData(judgeSessionKey, { pinSet: true, unlocked: false });
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== judgeSessionKey[0] });
    },
    onError: (err) => toast.error(err.message),
  });
  const { data, isPending, error, refetch } = useScorecardList();
  const { createScorecard, deleteScorecard } = useScorecardMutations();
  const [newOpen, setNewOpen] = useState(false);
  const [layoutId, setLayoutId] = useState("");
  const [title, setTitle] = useState("");
  const [toDelete, setToDelete] = useState<ScorecardSummary | null>(null);
  const [newLayoutOpen, setNewLayoutOpen] = useState(false);
  const [layoutFrom, setLayoutFrom] = useState(EMPTY_LAYOUT_ID);
  const [layoutTitle, setLayoutTitle] = useState("");
  const [changingPin, setChangingPin] = useState(false);

  const all = data?.scorecards ?? [];
  const events = all.filter((card) => !card.isTemplate);
  const templates = all.filter((card) => card.isTemplate);

  const openNew = (fromId?: string) => {
    const source = all.find((card) => card.id === fromId) ?? templates[0];
    setLayoutId(source?.id ?? "");
    setTitle(source ? `${source.title.replace(/^\d{4}\s*/, "")} ${new Date().getFullYear()}`.trim() : "");
    setNewOpen(true);
  };

  const create = () => {
    if (!layoutId || !title.trim()) return;
    createScorecard.mutate(
      { templateId: layoutId, title: title.trim() },
      {
        onSuccess: ({ id }) => {
          setNewOpen(false);
          navigate(`/event/${id}`);
        },
        onError: (err) => toast.error(err.message),
      },
    );
  };

  const openNewLayout = () => {
    setLayoutFrom(EMPTY_LAYOUT_ID);
    setLayoutTitle("");
    setNewLayoutOpen(true);
  };

  // A new layout opens straight in the layout editor (computers only, like editing).
  const createLayout = () => {
    if (!layoutTitle.trim()) return;
    createScorecard.mutate(
      { templateId: layoutFrom, title: layoutTitle.trim(), asLayout: true },
      {
        onSuccess: ({ id }) => {
          setNewLayoutOpen(false);
          navigate(`/event/${id}/edit`);
        },
        onError: (err) => toast.error(err.message),
      },
    );
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    const card = toDelete;
    deleteScorecard.mutate(card.isTemplate ? { id: card.id, layout: true } : card.id, {
      onSuccess: () => {
        setToDelete(null);
        toast.success(`Deleted ${card.title}`);
      },
      onError: (err) => toast.error(err.message),
    });
  };

  return (
    <div className={styles.page}>
      <title>Rodeo Scorecard</title>
      <meta name="description" content="Score trucking and forklift rodeo drivers on your phone. Every judge sees the same live scores." />
      <TopBar
        eyebrow="Event day · scoring"
        title="Rodeo Scorecard"
        actions={
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-lg" className={styles.lockButton} aria-label="Settings">
                <Settings size={19} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setChangingPin(true)}>
                <KeyRound size={16} /> Change judge PIN
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => lock.mutate()}>
                <Lock size={16} /> Lock this phone
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Screen</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={theme.mode} onValueChange={(value) => setTheme(value as ThemeMode)}>
                <DropdownMenuRadioItem value="light">Light</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="dark">Dark</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="auto">Match this phone</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />

      <main className={styles.main}>
        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>Events</h2>
            <span className={styles.sectionHint}>Tap an event to score it</span>
          </div>

          {isPending ? (
            <div className={styles.list}>
              {[0, 1, 2].map((key) => (
                <Skeleton key={key} className={styles.skeletonCard} />
              ))}
            </div>
          ) : error ? (
            <div className={styles.problem}>
              <p>Could not load the events. Check the phone's internet connection.</p>
              <Button variant="outline" onClick={() => refetch()}>Try again</Button>
            </div>
          ) : events.length === 0 ? (
            <div className={styles.empty}>
              <CalendarPlus size={28} className={styles.emptyIcon} />
              <strong>No events yet</strong>
              <p>Start one from a layout below. It gets the same sections and scoring, with no drivers.</p>
            </div>
          ) : (
            <ul className={styles.list}>
              {events.map((card) => (
                <li key={card.id} className={styles.eventCard}>
                  <Link to={`/event/${card.id}`} className={styles.eventLink}>
                    <span className={styles.eventTitle}>{card.title}</span>
                    <span className={styles.eventMeta}>
                      <Users size={14} /> {card.competitorCount} {card.competitorCount === 1 ? card.competitorLabel.toLowerCase() : `${card.competitorLabel.toLowerCase()}s`}
                      <span className={styles.dot} aria-hidden="true">·</span>
                      Updated {updatedLabel(card.updatedAt)}
                    </span>
                  </Link>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-lg" aria-label={`More for ${card.title}`}>
                        <MoreVertical size={18} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => openNew(card.id)}>
                        <CalendarPlus size={16} /> New event with this layout
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setToDelete(card)} className={styles.dangerItem}>
                        <Trash2 size={16} /> Delete event
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <ChevronRight size={18} className={styles.chevron} aria-hidden="true" />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>Layouts</h2>
            <span className={styles.sectionHint}>Blank score sheets</span>
            <DesktopOnly>
              <Button variant="outline" size="sm" className={styles.newLayoutButton} onClick={openNewLayout} disabled={isPending}>
                <Plus size={16} /> New layout
              </Button>
            </DesktopOnly>
          </div>
          {isPending ? (
            <Skeleton className={styles.skeletonCard} />
          ) : (
            <ul className={styles.list}>
              {templates.map((card) => (
                <li key={card.id} className={styles.templateCard}>
                  <LayoutTemplate size={18} className={styles.templateIcon} />
                  <div className={styles.templateText}>
                    <span className={styles.templateTitle}>{card.title}</span>
                    <span className={styles.eventMeta}>{card.sectionCount} {card.sectionCount === 1 ? "section" : "sections"}</span>
                  </div>
                  <DesktopOnly>
                    <Button variant="ghost" size="icon-lg" aria-label={`Edit ${card.title}`} onClick={() => navigate(`/event/${card.id}/edit`)}>
                      <PencilRuler size={18} />
                    </Button>
                    <Button variant="ghost" size="icon-lg" className={styles.deleteLayoutButton} aria-label={`Delete ${card.title}`} onClick={() => setToDelete(card)}>
                      <Trash2 size={18} />
                    </Button>
                  </DesktopOnly>
                  <Button variant="outline" onClick={() => openNew(card.id)}>Start event</Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      <div className={styles.dock}>
        <Button size="lg" className={styles.dockButton} onClick={() => openNew()} disabled={isPending || templates.length === 0}>
          <CalendarPlus size={18} /> New event
        </Button>
      </div>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New event</DialogTitle>
            <DialogDescription>
              Copies the sections and scoring of a layout. Drivers and scores start empty. Once the event starts its scorecard is locked, so edit the layout first (on a computer) if it needs changes.
            </DialogDescription>
          </DialogHeader>
          <form
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault();
              create();
            }}
          >
            <label className={styles.field}>
              <span>Layout</span>
              <Select value={layoutId} onValueChange={setLayoutId}>
                <SelectTrigger className={styles.tall}>
                  <SelectValue placeholder="Choose a layout" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Layouts</SelectLabel>
                    {templates.map((card) => (
                      <SelectItem key={card.id} value={card.id}>{card.title}</SelectItem>
                    ))}
                  </SelectGroup>
                  {events.length ? (
                    <SelectGroup>
                      <SelectLabel>Copy an event's layout</SelectLabel>
                      {events.map((card) => (
                        <SelectItem key={card.id} value={card.id}>{card.title}</SelectItem>
                      ))}
                    </SelectGroup>
                  ) : null}
                </SelectContent>
              </Select>
            </label>
            <label className={styles.field}>
              <span>Event name</span>
              <Input className={styles.tall} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. 2027 Truck Rodeo" maxLength={120} required />
            </label>
            <DialogFooter>
              <Button variant="outline" size="lg" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" size="lg" disabled={!layoutId || !title.trim() || createScorecard.isPending}>
                {createScorecard.isPending ? "Creating…" : "Create event"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={newLayoutOpen} onOpenChange={setNewLayoutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New layout</DialogTitle>
            <DialogDescription>
              A layout is a blank score sheet: its sections, check boxes and scoring. Start empty or copy one you have, then set it up in the editor. Events started from it get a copy.
            </DialogDescription>
          </DialogHeader>
          <form
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault();
              createLayout();
            }}
          >
            <label className={styles.field}>
              <span>Layout name</span>
              <Input className={styles.tall} value={layoutTitle} onChange={(event) => setLayoutTitle(event.target.value)} placeholder="e.g. Forklift rodeo" maxLength={120} required autoFocus />
            </label>
            <label className={styles.field}>
              <span>Start from</span>
              <Select value={layoutFrom} onValueChange={setLayoutFrom}>
                <SelectTrigger className={styles.tall}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={EMPTY_LAYOUT_ID}>Empty layout (no sections yet)</SelectItem>
                  {templates.length ? (
                    <SelectGroup>
                      <SelectLabel>Copy a layout</SelectLabel>
                      {templates.map((card) => (
                        <SelectItem key={card.id} value={card.id}>{card.title}</SelectItem>
                      ))}
                    </SelectGroup>
                  ) : null}
                  {events.length ? (
                    <SelectGroup>
                      <SelectLabel>Copy an event's layout</SelectLabel>
                      {events.map((card) => (
                        <SelectItem key={card.id} value={card.id}>{card.title}</SelectItem>
                      ))}
                    </SelectGroup>
                  ) : null}
                </SelectContent>
              </Select>
            </label>
            <DialogFooter>
              <Button variant="outline" size="lg" onClick={() => setNewLayoutOpen(false)}>Cancel</Button>
              <Button type="submit" size="lg" disabled={!layoutTitle.trim() || createScorecard.isPending}>
                {createScorecard.isPending ? "Creating…" : "Create and edit"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ChangePinDialog open={changingPin} onOpenChange={setChangingPin} />

      <Dialog open={Boolean(toDelete)} onOpenChange={(open) => !open && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {toDelete?.title}?</DialogTitle>
            <DialogDescription>
              {toDelete?.isTemplate
                ? "This removes the layout from every phone, so no new events can start from it. Events already started from it keep their scorecard and scores. It cannot be undone."
                : `This removes the event and all ${toDelete?.competitorCount ?? 0} of its drivers and scores from every phone. It cannot be undone.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" size="lg" onClick={() => setToDelete(null)}>Keep it</Button>
            <Button variant="destructive" size="lg" onClick={confirmDelete} disabled={deleteScorecard.isPending}>
              {deleteScorecard.isPending ? "Deleting…" : toDelete?.isTemplate ? "Delete layout" : "Delete event"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}