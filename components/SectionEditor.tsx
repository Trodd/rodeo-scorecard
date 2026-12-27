import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { Button } from "./Button";
import { Input } from "./Input";
import { Textarea } from "./Textarea";
import { Switch } from "./Switch";
import { NumberInput } from "./NumberInput";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./Collapsible";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./DropdownMenu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./Select";
import { newLayoutId } from "../helpers/newLayoutId";
import { scoring, type Category, type ChecklistGroup, type ChecklistItem, type ScorePart } from "../helpers/scoring";
import styles from "./SectionEditor.module.css";

const NONE = "__none";

function move<T>(list: T[], index: number, by: number): T[] {
  const target = index + by;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function RowMenu({
  label,
  index,
  count,
  onMove,
  onRemove,
  removeLabel,
}: {
  label: string;
  index: number;
  count: number;
  onMove: (by: number) => void;
  onRemove: () => void;
  removeLabel: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-lg" className={styles.menuButton} aria-label={`More for ${label}`}>
          <MoreHorizontal size={18} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem disabled={index === 0} onSelect={() => onMove(-1)}>
          <ArrowUp size={16} /> Move up
        </DropdownMenuItem>
        <DropdownMenuItem disabled={index === count - 1} onSelect={() => onMove(1)}>
          <ArrowDown size={16} /> Move down
        </DropdownMenuItem>
        <DropdownMenuItem className={styles.danger} onSelect={onRemove}>
          <Trash2 size={16} /> {removeLabel}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** One section of a layout, opened up for editing. */
export function SectionEditor({
  category,
  mode,
  index,
  count,
  otherSections,
  pointUnit,
  defaultOpen = false,
  onChange,
  onMove,
  onRemove,
}: {
  category: Category;
  mode: "points" | "checkoffs";
  index: number;
  count: number;
  otherSections: { id: string; name: string }[];
  pointUnit: string | null;
  defaultOpen?: boolean;
  onChange: (category: Category) => void;
  onMove: (by: number) => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const groups = category.checklistGroups ?? [];
  const parts = scoring.partsFor(category);
  const boxCount = scoring.checklistItems(category).length;
  const defaultPoints = scoring.checkoffPoints(category);
  const unit = pointUnit || "pts";

  const summary =
    mode === "checkoffs"
      ? boxCount
        ? `${boxCount} ${boxCount === 1 ? "box" : "boxes"}${groups.length > 1 ? ` in ${groups.length} groups` : ""}`
        : `One check-off · ${defaultPoints} ${unit}`
      : `${parts.length} score ${parts.length === 1 ? "box" : "boxes"} · max ${parts.reduce((sum, part) => sum + (Number(part.max) || 0), 0)}`;

  const setGroups = (next: ChecklistGroup[]) => onChange({ ...category, checklistGroups: next });
  const setGroup = (groupIndex: number, group: ChecklistGroup) => setGroups(groups.map((entry, i) => (i === groupIndex ? group : entry)));
  const setItems = (groupIndex: number, items: ChecklistItem[]) => setGroup(groupIndex, { ...groups[groupIndex], items });
  const addItem = (groupIndex: number) => {
    const items = groups[groupIndex].items;
    const last = items[items.length - 1];
    setItems(groupIndex, [...items, { id: newLayoutId(), name: "", points: last && scoring.hasOwnPoints(last) ? last.points : null }]);
  };
  // Points mode: a section with no parts scores one box whose id is the section's own id, so existing scores stay put.
  const setParts = (next: ScorePart[]) => onChange({ ...category, parts: next });
  const editPart = (partIndex: number, patch: Partial<ScorePart>) => {
    if (!category.parts?.length) {
      if (patch.max !== undefined) onChange({ ...category, max: patch.max });
      if (patch.name !== undefined) setParts([{ ...parts[0], ...patch }]);
      return;
    }
    setParts(parts.map((part, i) => (i === partIndex ? { ...part, ...patch } : part)));
  };

  return (
    <Collapsible open={open} onOpenChange={setOpen} className={styles.card}>
      <CollapsibleTrigger className={styles.head}>
        <span className={styles.number}>{index + 1}</span>
        <span className={styles.headText}>
          <span className={styles.headName}>{category.name || "Untitled section"}</span>
          <span className={styles.headMeta}>{summary}</span>
        </span>
        <ChevronDown size={18} className={`${styles.chevron} ${open ? styles.chevronOpen : ""}`} />
      </CollapsibleTrigger>

      <CollapsibleContent>
        <div className={styles.body}>
          <label className={styles.field}>
            <span>Section name</span>
            <Input value={category.name} maxLength={120} placeholder="e.g. Pre-trip inspection" onChange={(event) => onChange({ ...category, name: event.target.value })} />
          </label>
          <label className={styles.field}>
            <span>Instructions for judges <em>optional</em></span>
            <Textarea
              rows={2}
              maxLength={2000}
              value={category.instructions ?? ""}
              placeholder="Shown above this section on the score sheet"
              onChange={(event) => onChange({ ...category, instructions: event.target.value })}
            />
          </label>

          {mode === "checkoffs" ? (
            <>
              <label className={styles.field}>
                <span>{boxCount ? "Points for a box with no points of its own" : "Points when checked off"}</span>
                <NumberInput
                  className={styles.narrow}
                  allowNegative
                  value={category.presetPoints ?? category.max ?? 0}
                  onChange={(value) => onChange({ ...category, presetPoints: value ?? 0 })}
                  aria-label="Default points"
                />
              </label>

              {groups.map((group, groupIndex) => (
                <div key={group.id} className={styles.group}>
                  <div className={styles.groupHead}>
                    <Input
                      className={styles.groupName}
                      value={group.name}
                      maxLength={120}
                      placeholder="Group name (optional)"
                      onChange={(event) => setGroup(groupIndex, { ...group, name: event.target.value })}
                    />
                    <RowMenu
                      label={group.name || "this group"}
                      index={groupIndex}
                      count={groups.length}
                      onMove={(by) => setGroups(move(groups, groupIndex, by))}
                      onRemove={() => setGroups(groups.filter((_, i) => i !== groupIndex))}
                      removeLabel="Remove group"
                    />
                  </div>
                  <label className={styles.switchRow}>
                    <Switch checked={Boolean(group.pickOne)} onCheckedChange={(checked) => setGroup(groupIndex, { ...group, pickOne: checked })} />
                    <span>
                      Check one only
                      <small>Checking a box clears the others in this group</small>
                    </span>
                  </label>

                  <ul className={styles.items}>
                    {group.items.map((item, itemIndex) => (
                      <li key={item.id} className={styles.box}>
                        <Textarea
                          className={styles.boxName}
                          rows={1}
                          disableResize
                          value={item.name}
                          maxLength={200}
                          placeholder="What the judge checks"
                          aria-label="Box name"
                          enterKeyHint="done"
                          onChange={(event) => {
                            const name = event.target.value.replace(/\s*\n\s*/g, " ");
                            setItems(groupIndex, group.items.map((entry, i) => (i === itemIndex ? { ...entry, name } : entry)));
                          }}
                        />
                        <span className={styles.boxPointsLabel}>
                          {item.points == null ? `Uses section default (${defaultPoints})` : item.points < 0 ? "Deduction" : "Points"}
                        </span>
                        <NumberInput
                          className={styles.itemPoints}
                          allowNegative
                          allowEmpty
                          value={item.points}
                          placeholder={String(defaultPoints)}
                          aria-label={`Points for ${item.name || "this box"}`}
                          onChange={(value) => setItems(groupIndex, group.items.map((entry, i) => (i === itemIndex ? { ...entry, points: value } : entry)))}
                        />
                        <RowMenu
                          label={item.name || "this box"}
                          index={itemIndex}
                          count={group.items.length}
                          onMove={(by) => setItems(groupIndex, move(group.items, itemIndex, by))}
                          onRemove={() => setItems(groupIndex, group.items.filter((_, i) => i !== itemIndex))}
                          removeLabel="Remove box"
                        />
                      </li>
                    ))}
                  </ul>
                  <Button variant="ghost" className={styles.addSmall} onClick={() => addItem(groupIndex)}>
                    <Plus size={16} /> Add box
                  </Button>
                </div>
              ))}

              <Button
                variant="outline"
                onClick={() => setGroups([...groups, { id: newLayoutId(), name: "", items: [{ id: newLayoutId(), name: "", points: null }] }])}
              >
                <Plus size={16} /> Add group of boxes
              </Button>

              {otherSections.length ? (
                <label className={styles.field}>
                  <span>Deduction limit <em>optional</em></span>
                  <Select
                    value={category.limitedBy && otherSections.some((entry) => entry.id === category.limitedBy) ? category.limitedBy : NONE}
                    onValueChange={(value) => onChange({ ...category, limitedBy: value === NONE ? undefined : value })}
                  >
                    <SelectTrigger className={styles.tall}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>No limit</SelectItem>
                      {otherSections.map((entry) => (
                        <SelectItem key={entry.id} value={entry.id}>
                          Never take away more than "{entry.name || "Untitled"}" earned
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
              ) : null}
            </>
          ) : (
            <>
              <div className={styles.partsHead}>
                <span>Score box</span>
                <span>Max</span>
              </div>
              <ul className={styles.items}>
                {parts.map((part, partIndex) => (
                  <li key={part.id} className={styles.item}>
                    <Input
                      className={styles.itemName}
                      value={part.name}
                      maxLength={120}
                      placeholder="e.g. Backing"
                      aria-label="Score box name"
                      onChange={(event) => editPart(partIndex, { name: event.target.value })}
                    />
                    <NumberInput
                      className={styles.itemPoints}
                      value={part.max}
                      aria-label={`Max for ${part.name || "this box"}`}
                      onChange={(value) => editPart(partIndex, { max: value ?? 0 })}
                    />
                    {category.parts?.length ? (
                      <RowMenu
                        label={part.name || "this score box"}
                        index={partIndex}
                        count={parts.length}
                        onMove={(by) => setParts(move(parts, partIndex, by))}
                        onRemove={() => (parts.length > 1 ? setParts(parts.filter((_, i) => i !== partIndex)) : undefined)}
                        removeLabel={parts.length > 1 ? "Remove score box" : "Keep at least one box"}
                      />
                    ) : (
                      <span className={styles.menuSpacer} />
                    )}
                  </li>
                ))}
              </ul>
              <Button variant="ghost" className={styles.addSmall} onClick={() => setParts([...parts, { id: newLayoutId(), name: "", max: parts[parts.length - 1]?.max ?? 10 }])}>
                <Plus size={16} /> Add score box
              </Button>
            </>
          )}

          <div className={styles.footer}>
            <Button variant="ghost" size="sm" disabled={index === 0} onClick={() => onMove(-1)}>
              <ArrowUp size={15} /> Up
            </Button>
            <Button variant="ghost" size="sm" disabled={index === count - 1} onClick={() => onMove(1)}>
              <ArrowDown size={15} /> Down
            </Button>
            <Button variant="ghost" size="sm" className={styles.danger} onClick={onRemove}>
              <Trash2 size={15} /> Remove section
            </Button>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}