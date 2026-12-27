import { Button } from "./Button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./Dialog";
import styles from "./PrintSidesDialog.module.css";

/** Asks single or double sided before printing score sheets, like the original app did. */
export function PrintSidesDialog({
  open,
  onOpenChange,
  title,
  manySheets,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** True when printing more than one sheet, so single sided means one page per driver. */
  manySheets: boolean;
  onPick: (doubleSided: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Print single sided or double sided?</DialogDescription>
        </DialogHeader>
        <div className={styles.choices}>
          <button type="button" className={styles.choice} onClick={() => onPick(false)}>
            <strong>Single sided</strong>
            <span>{manySheets ? "One page for each driver." : "Fits on one page."}</span>
          </button>
          <button type="button" className={styles.choice} onClick={() => onPick(true)}>
            <strong>Double sided</strong>
            <span>Front and back. Also turn on two-sided in your printer's options.</span>
          </button>
        </div>
        <DialogFooter>
          <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>Cancel</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
