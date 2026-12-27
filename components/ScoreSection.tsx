import { useEffect, useState } from "react";
import { Checkbox } from "./Checkbox";
import { Input } from "./Input";
import { scoring, type Category, type Competitor, type ScorecardLayout } from "../helpers/scoring";
import type { ScoreChange } from "../endpoints/competitors/score_POST.schema";
import styles from "./ScoreSection.module.css";

function PartInput({ value, label, onCommit }: { value: number | ""; label: string; onCommit: (value: number | "") => void }) {
  const [text, setText] = useState(value === "" || value == null ? "" : String(value));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setText(value === "" || value == null ? "" : String(value));
  }, [value, focused]);
  const commit = () => {
    const trimmed = text.trim();
    const next = trimmed === "" ? "" : Number(trimmed.replace(",", "."));
    if (next !== "" && !Number.isFinite(next)) {
      setText(value === "" ? "" : String(value));
      return;
    }
    if (next !== value) onCommit(next);
  };
  return (
    <Input
      className={styles.partInput}
      inputMode="decimal"
      value={text}
      aria-label={label}
      placeholder="—"
      onFocus={() => setFocused(true)}
      onChange={(event) => setText(event.target.value)}
      onBlur={() => {
        setFocused(false);
        commit();
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") (event.target as HTMLInputElement).blur();
      }}
    />
  );
}

/** One section of a driver's score sheet: its checkboxes or score boxes and its subtotal. */
export function ScoreSection({
  card,
  category,
  competitor,
  onChange,
  className,
}: {
  card: ScorecardLayout;
  category: Category;
  competitor: Competitor;
  onChange: (change: ScoreChange) => void;
  className?: string;
}) {
  const subtotal = scoring.sectionScore(card, competitor, category);
  const hasChecklist = scoring.checklistItems(category).length > 0;
  const checks = competitor.checklistChecks[category.id] ?? {};

  let body;
  if (card.scoreEntryMode === "checkoffs" && hasChecklist) {
    body = (category.checklistGroups ?? []).map((group) => (
      <div key={group.id} className={styles.group}>
        <div className={styles.groupHead}>
          <h3 className={styles.groupName}>{group.name}</h3>
          {group.pickOne ? <span className={styles.pickOne}>Check one</span> : null}
        </div>
        <div className={styles.items}>
          {group.items.map((item) => {
            const checked = Boolean(checks[item.id]);
            const points = scoring.itemPoints(category, item);
            return (
              <label key={item.id} className={`${styles.item} ${checked ? styles.itemChecked : ""} ${group.pickOne ? styles.itemRound : ""}`}>
                <Checkbox
                  className={styles.box}
                  checked={checked}
                  onChange={(event) => onChange({ kind: "checklist", categoryId: category.id, itemId: item.id, checked: event.target.checked })}
                />
                <span className={styles.itemName}>{item.name}</span>
                {scoring.hasOwnPoints(item) || points !== 0 ? (
                  <span className={`${styles.points} ${points < 0 ? styles.pointsMinus : ""}`}>{scoring.pointsLabel(card, points)}</span>
                ) : null}
              </label>
            );
          })}
        </div>
      </div>
    ));
  } else if (card.scoreEntryMode === "checkoffs") {
    const checked = Boolean(competitor.checks[category.id]);
    body = (
      <label className={`${styles.item} ${checked ? styles.itemChecked : ""}`}>
        <Checkbox
          className={styles.box}
          checked={checked}
          onChange={(event) => onChange({ kind: "checkoff", categoryId: category.id, checked: event.target.checked })}
        />
        <span className={styles.itemName}>No scoring errors</span>
        <span className={styles.points}>{scoring.pointsLabel(card, scoring.checkoffPoints(category))}</span>
      </label>
    );
  } else {
    body = (
      <div className={styles.parts}>
        {scoring.partsFor(category).map((part) => (
          <div key={part.id} className={styles.part}>
            <span className={styles.partName}>
              {part.name}
              <small>of {scoring.formatScore(Number(part.max) || 0)}</small>
            </span>
            <PartInput
              value={competitor.scores[part.id] ?? ""}
              label={`${category.name} ${part.name} score`}
              onCommit={(value) => onChange({ kind: "points", categoryId: category.id, partId: part.id, value })}
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <section className={`${styles.section} ${className ?? ""}`}>
      <header className={styles.head}>
        <h2 className={styles.title}>{category.name}</h2>
        <span className={styles.headTotal} aria-label={`${category.name} subtotal`}>
          {scoring.formatScore(subtotal)}
          {card.pointUnit ? <small>{card.pointUnit}</small> : null}
        </span>
      </header>
      {category.instructions ? <p className={styles.instructions}>{category.instructions}</p> : null}
      <div className={styles.body}>{body}</div>
    </section>
  );
}