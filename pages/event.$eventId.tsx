import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { Crown, Search, UserPlus, Users, X } from "lucide-react";
import { TopBar } from "../components/TopBar";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Skeleton } from "../components/Skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/Select";
import { DriverFormDialog } from "../components/DriverFormDialog";
import { ExportMenu } from "../components/ExportMenu";
import { PrintMenu } from "../components/PrintMenu";
import { useScorecard } from "../helpers/useScorecard";
import { useScorecardMutations } from "../helpers/useScorecardMutations";
import { scoring } from "../helpers/scoring";
import { toast } from "../helpers/toast";
import { useNavigate } from "react-router";
import styles from "./event.$eventId.module.css";

const ALL = "__all";

export default function EventRosterPage() {
  const { eventId = "" } = useParams();
  const navigate = useNavigate();
  const { data, isPending, error, refetch } = useScorecard(eventId);
  const { addCompetitor } = useScorecardMutations(eventId);
  const [adding, setAdding] = useState(false);
  const [truck, setTruck] = useState(ALL);
  const [location, setLocation] = useState(ALL);
  const [search, setSearch] = useState("");

  const card = data?.scorecard;
  const competitors = data?.competitors ?? [];
  const truckField = card ? scoring.filterField(card, "truck") : undefined;
  const locationField = card ? scoring.filterField(card, "location") : undefined;
  const optionsFor = (fieldId?: string) =>
    fieldId
      ? Array.from(new Set(competitors.map((item) => (item.info[fieldId] ?? "").trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b))
      : [];
  const truckOptions = optionsFor(truckField?.id);
  const locationOptions = optionsFor(locationField?.id);

  const rows = useMemo(() => {
    if (!card) return [];
    const query = search.trim().toLowerCase();
    return scoring
      .ranked(card, competitors)
      .filter((item) => truck === ALL || !truckField || (item.info[truckField.id] ?? "").trim() === truck)
      .filter((item) => location === ALL || !locationField || (item.info[locationField.id] ?? "").trim() === location)
      .filter((item) => !query || item.name.toLowerCase().includes(query));
  }, [card, competitors, truck, location, search, truckField, locationField]);

  const filtered = truck !== ALL || location !== ALL;
  const leader = filtered || search ? null : rows[0];
  const label = card?.competitorLabel || "Driver";
  const plural = `${label.toLowerCase()}s`;

  if (error) {
    return (
      <div className={styles.page}>
        <TopBar backTo="/" backLabel="Back to events" title="Event" />
        <main className={styles.main}>
          <div className={styles.problem}>
            <p>{error.message}</p>
            <Button variant="outline" onClick={() => refetch()}>Try again</Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <title>{card ? `${card.title} | Rodeo Scorecard` : "Rodeo Scorecard"}</title>
      <TopBar
        backTo="/"
        backLabel="Back to events"
        eyebrow={card ? (card.scoringMode === "penalties" ? "Lowest score wins" : "Highest score wins") : "Loading"}
        title={card?.title ?? "…"}
        actions={
          data ? (
            <>
              <PrintMenu detail={data} />
              <ExportMenu detail={data} />
            </>
          ) : null
        }
      />

      <main className={styles.main}>
        {isPending || !card ? (
          <>
            <Skeleton className={styles.skeletonSummary} />
            {[0, 1, 2, 3].map((key) => (
              <Skeleton key={key} className={styles.skeletonRow} />
            ))}
          </>
        ) : (
          <>
            <section className={styles.summary} aria-label="Summary">
              <div className={styles.summaryCell}>
                <span className={styles.summaryLabel}>{label}s</span>
                <strong className={styles.summaryValue}>{competitors.length}</strong>
              </div>
              <div className={`${styles.summaryCell} ${styles.leaderCell}`}>
                <span className={styles.summaryLabel}><Crown size={13} /> {filtered ? "Leader in filter" : "Current leader"}</span>
                <strong className={styles.leaderName}>
                  {(filtered ? rows[0] : leader)?.name ?? "—"}
                </strong>
              </div>
            </section>

            {card.instructions ? <p className={styles.instructions}>{card.instructions}</p> : null}

            {competitors.length > 0 ? (
              <section className={styles.filters} aria-label={`Filter ${plural}`}>
                <div className={styles.searchWrap}>
                  <Search size={16} className={styles.searchIcon} />
                  <Input
                    className={styles.search}
                    placeholder={`Find a ${label.toLowerCase()}`}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    aria-label={`Find a ${label.toLowerCase()} by name`}
                  />
                </div>
                {truckField && truckOptions.length > 0 ? (
                  <Select value={truck} onValueChange={setTruck}>
                    <SelectTrigger className={styles.filterSelect} aria-label={`Filter by ${truckField.name}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL}>All {truckField.name.toLowerCase()}s</SelectItem>
                      {truckOptions.map((option) => (
                        <SelectItem key={option} value={option}>{option}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : null}
                {locationField && locationOptions.length > 0 ? (
                  <Select value={location} onValueChange={setLocation}>
                    <SelectTrigger className={styles.filterSelect} aria-label={`Filter by ${locationField.name}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL}>All locations</SelectItem>
                      {locationOptions.map((option) => (
                        <SelectItem key={option} value={option}>{option}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : null}
                {filtered ? (
                  <Button variant="ghost" onClick={() => { setTruck(ALL); setLocation(ALL); }}>
                    <X size={15} /> Clear
                  </Button>
                ) : null}
              </section>
            ) : null}

            {competitors.length === 0 ? (
              <div className={styles.empty}>
                <Users size={28} className={styles.emptyIcon} />
                <strong>The score sheet is ready</strong>
                <p>Add the first {label.toLowerCase()} to start scoring.</p>
              </div>
            ) : rows.length === 0 ? (
              <p className={styles.noMatch}>No {plural} match.</p>
            ) : (
              <ol className={styles.roster}>
                {rows.map((competitor, index) => {
                  const totalScore = scoring.total(card, competitor);
                  const details = card.fields.map((field) => competitor.info[field.id]).filter(Boolean).slice(0, 3);
                  return (
                    <li key={competitor.id}>
                      <Link to={`/event/${card.id}/driver/${competitor.id}`} className={styles.row}>
                        <span className={`${styles.rank} ${index === 0 ? styles.rankFirst : ""}`}>{index + 1}</span>
                        <span className={styles.rowText}>
                          <span className={styles.rowName}>{competitor.name}</span>
                          {details.length ? <span className={styles.rowDetails}>{details.join(" · ")}</span> : null}
                          <span className={styles.subtotals}>
                            {card.categories.map((category) => (
                              <span key={category.id} className={styles.subtotal}>
                                {category.name} <b>{scoring.formatScore(scoring.sectionScore(card, competitor, category))}</b>
                              </span>
                            ))}
                          </span>
                        </span>
                        <span className={styles.total}>
                          {scoring.formatScore(totalScore)}
                          {card.pointUnit ? <small>{card.pointUnit}</small> : null}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            )}
          </>
        )}
      </main>

      <div className={styles.dock}>
        <Button size="lg" className={styles.dockButton} onClick={() => setAdding(true)} disabled={!card}>
          <UserPlus size={18} /> Add {label.toLowerCase()}
        </Button>
      </div>

      {card ? (
        <DriverFormDialog
          open={adding}
          onOpenChange={setAdding}
          card={card}
          competitors={competitors}
          saving={addCompetitor.isPending}
          onSubmit={(values) =>
            addCompetitor.mutate(
              { scorecardId: card.id, ...values },
              {
                onSuccess: ({ competitorId }) => {
                  setAdding(false);
                  navigate(`/event/${card.id}/driver/${competitorId}`);
                },
                onError: (err) => toast.error(err.message),
              },
            )
          }
        />
      ) : null}
    </div>
  );
}