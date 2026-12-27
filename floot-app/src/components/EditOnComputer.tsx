import { Link } from "react-router";
import { Monitor } from "lucide-react";
import { TopBar } from "./TopBar";
import { Button } from "./Button";
import styles from "./EditOnComputer.module.css";

/** Shown instead of the layout editor on phones and tablets. */
export function EditOnComputer() {
  return (
    <div className={styles.page}>
      <TopBar backTo="/" backLabel="Back to events" eyebrow="Layouts" title="Edit on a computer" />
      <main className={styles.main}>
        <div className={styles.notice}>
          <Monitor size={28} className={styles.icon} />
          <strong>Layouts are edited on a computer</strong>
          <p>Open Rodeo Scorecard on a computer to add or change sections, checkboxes and points. Phones are for scoring.</p>
          <Button asChild variant="outline">
            <Link to="/">Back to events</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
