import { useState } from "react";
import { Download, FileSpreadsheet, Mail } from "lucide-react";
import { Button } from "./Button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./DropdownMenu";
import { excelExport } from "../helpers/excelExport";
import type { ScorecardDetail } from "../helpers/scoring";
import { toast } from "../helpers/toast";
import styles from "./ExportMenu.module.css";

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** "Excel" button for an event: email the results sheet, or just download it. */
export function ExportMenu({ detail, className }: { detail: ScorecardDetail; className?: string }) {
  const [busy, setBusy] = useState(false);
  const title = detail.scorecard.title;

  const build = () => {
    const blob = excelExport.workbookBlob(detail);
    return { blob, name: excelExport.fileName(detail.scorecard) };
  };

  const email = async () => {
    setBusy(true);
    try {
      const { blob, name } = build();
      const file = new File([blob], name, { type: blob.type });
      // Phones (and Windows Chrome/Edge) open the share sheet: pick Mail, Gmail or Outlook and the sheet is attached.
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: `${title} scores`, text: `Scores for ${title}, exported ${new Date().toLocaleString()}.` });
          return;
        } catch (error) {
          if ((error as DOMException)?.name === "AbortError") return;
        }
      }
      // No share sheet here: download the sheet and open a new email to attach it to.
      download(blob, name);
      const subject = encodeURIComponent(`${title} scores`);
      const body = encodeURIComponent(`Scores for ${title} are attached (${name}).\n\nThe file is in your Downloads folder: attach it before sending.`);
      window.location.href = `mailto:?subject=${subject}&body=${body}`;
      toast.success("Excel sheet downloaded. Attach it to the email that opened.");
    } catch (error) {
      console.error("Excel export failed", error);
      toast.error("Could not make the Excel sheet.");
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    try {
      const { blob, name } = build();
      download(blob, name);
      toast.success("Excel sheet downloaded.");
    } catch (error) {
      console.error("Excel export failed", error);
      toast.error("Could not make the Excel sheet.");
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className={`${styles.trigger} ${className ?? ""}`} disabled={busy} aria-label="Excel results">
          <FileSpreadsheet size={17} /> Excel
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => void email()} disabled={detail.competitors.length === 0}>
          <Mail size={16} /> Email Excel sheet
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={save} disabled={detail.competitors.length === 0}>
          <Download size={16} /> Download Excel sheet
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
