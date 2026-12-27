import type { ReactNode } from "react";
import { Link } from "react-router";
import { ChevronLeft } from "lucide-react";
import styles from "./TopBar.module.css";

/** The pine-green band at the top of every screen. */
export function TopBar({
  title,
  eyebrow,
  backTo,
  backLabel = "Back",
  actions,
  className,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  backTo?: string;
  backLabel?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={`${styles.bar} ${className ?? ""}`}>
      <div className={styles.inner}>
        {backTo ? (
          <Link to={backTo} className={styles.back} aria-label={backLabel}>
            <ChevronLeft size={22} />
          </Link>
        ) : (
          <span className={styles.mark} aria-hidden="true">R</span>
        )}
        <div className={styles.titles}>
          {eyebrow ? <span className={styles.eyebrow}>{eyebrow}</span> : null}
          <h1 className={styles.title}>{title}</h1>
        </div>
        {actions ? <div className={styles.actions}>{actions}</div> : null}
      </div>
    </header>
  );
}