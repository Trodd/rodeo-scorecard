import { useState } from "react";
import { FileText, ListOrdered, Printer, Files } from "lucide-react";
import { Button } from "./Button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./DropdownMenu";
import { PrintSidesDialog } from "./PrintSidesDialog";
import { printSheets } from "../helpers/printSheets";
import type { ScorecardDetail } from "../helpers/scoring";
import styles from "./PrintMenu.module.css";

type Job = "all" | "blank";

/** "Print" button for an event: the standings, every driver's score sheet, or a blank sheet to fill in by hand. */
export function PrintMenu({ detail }: { detail: ScorecardDetail }) {
  const [asking, setAsking] = useState<Job | null>(null);
  const none = detail.competitors.length === 0;

  const pick = (doubleSided: boolean) => {
    const job = asking;
    setAsking(null);
    // Let the window close first so the print preview opens on a settled page.
    setTimeout(() => {
      if (job === "all") printSheets.sheets(detail, doubleSided);
      else printSheets.blank(detail, doubleSided);
    }, 150);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className={styles.trigger} aria-label="Print">
            <Printer size={17} /> <span className={styles.label}>Print</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => printSheets.standings(detail)} disabled={none}>
            <ListOrdered size={16} /> Print standings
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setAsking("all")} disabled={none}>
            <Files size={16} /> Print all score sheets
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setAsking("blank")}>
            <FileText size={16} /> Print a blank score sheet
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <PrintSidesDialog
        open={asking !== null}
        onOpenChange={(open) => (open ? null : setAsking(null))}
        title={asking === "blank" ? "Print a blank score sheet" : "Print all score sheets"}
        manySheets={asking === "all" && detail.competitors.length > 1}
        onPick={pick}
      />
    </>
  );
}
