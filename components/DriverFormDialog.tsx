import { useEffect, useId, useState } from "react";
import { Button } from "./Button";
import { Input } from "./Input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./Dialog";
import { scoring, type Competitor, type ScorecardLayout } from "../helpers/scoring";
import styles from "./DriverFormDialog.module.css";

export type DriverFormValues = { name: string; info: Record<string, string> };

/**
 * Add or edit a driver: their name plus the scorecard's info fields. When adding, shared
 * fields (location, date…) are filled in from the last driver added; personal ones never are.
 */
export function DriverFormDialog({
  open,
  onOpenChange,
  card,
  competitors,
  editing,
  saving,
  onSubmit,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  card: ScorecardLayout;
  competitors: Competitor[];
  editing?: Competitor | null;
  saving: boolean;
  onSubmit: (values: DriverFormValues) => void;
  className?: string;
}) {
  const listId = useId();
  const [name, setName] = useState("");
  const [info, setInfo] = useState<Record<string, string>>({});
  const [copiedFrom, setCopiedFrom] = useState<string | null>(null);
  const label = card.competitorLabel || "Driver";

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name);
      setInfo({ ...editing.info });
      setCopiedFrom(null);
      return;
    }
    const last = competitors[competitors.length - 1];
    const start: Record<string, string> = {};
    let copied = false;
    for (const field of card.fields) {
      const value = last && !scoring.isPersonalField(field) ? last.info[field.id] ?? "" : "";
      if (value) copied = true;
      start[field.id] = value;
    }
    setName("");
    setInfo(start);
    setCopiedFrom(copied && last ? last.name : null);
    // Only when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const submit = () => {
    if (!name.trim()) return;
    onSubmit({ name: name.trim(), info });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`${styles.content} ${className ?? ""}`}>
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${label.toLowerCase()}` : `Add ${label.toLowerCase()}`}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Change the name or details. Scores are kept."
              : copiedFrom
                ? `Filled in from ${copiedFrom}. Change anything that is different.`
                : "Enter the name. The other boxes are optional."}
          </DialogDescription>
        </DialogHeader>
        <form
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <label className={styles.field}>
            <span>{label} name</span>
            <Input className={styles.tall} value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" autoFocus maxLength={120} required />
          </label>
          {card.fields.map((field) => {
            const used = scoring.isPersonalField(field)
              ? []
              : Array.from(new Set(competitors.map((item) => item.info[field.id]).filter(Boolean)));
            return (
              <label key={field.id} className={styles.field}>
                <span>{field.name}</span>
                <Input
                  className={styles.tall}
                  value={info[field.id] ?? ""}
                  onChange={(event) => setInfo((current) => ({ ...current, [field.id]: event.target.value }))}
                  autoComplete="off"
                  maxLength={300}
                  list={used.length ? `${listId}-${field.id}` : undefined}
                />
                {used.length ? (
                  <datalist id={`${listId}-${field.id}`}>
                    {used.map((option) => (
                      <option key={option} value={option} />
                    ))}
                  </datalist>
                ) : null}
              </label>
            );
          })}
          <DialogFooter className={styles.footer}>
            <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" size="lg" disabled={!name.trim() || saving}>
              {saving ? "Saving…" : editing ? "Save" : "Add to list"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}