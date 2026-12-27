import { useEffect, useState } from "react";
import { Input } from "./Input";
import styles from "./NumberInput.module.css";

function parse(text: string): number | null {
  const cleaned = text.trim().replace(",", ".").replace("−", "-");
  if (cleaned === "" || cleaned === "-" || cleaned === ".") return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/**
 * A number box for points. Phone number pads often have no minus key,
 * so deductions get a ± button that flips the sign.
 */
export function NumberInput({
  value,
  onChange,
  allowEmpty = false,
  allowNegative = false,
  placeholder,
  className,
  "aria-label": ariaLabel,
}: {
  value: number | null | undefined;
  onChange: (value: number | null) => void;
  allowEmpty?: boolean;
  allowNegative?: boolean;
  placeholder?: string;
  className?: string;
  "aria-label"?: string;
}) {
  const [text, setText] = useState(value == null ? "" : String(value));

  // Follow outside changes (discard, reload) without fighting the judge's typing.
  useEffect(() => {
    if (parse(text) !== (value ?? null)) setText(value == null ? "" : String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const commit = (next: string) => {
    setText(next);
    const parsed = parse(next);
    if (parsed !== null) onChange(allowNegative ? parsed : Math.abs(parsed));
    else if (allowEmpty && next.trim() === "") onChange(null);
  };

  const negative = (value ?? 0) < 0;

  return (
    <div className={`${styles.wrap} ${className ?? ""}`}>
      {allowNegative ? (
        <button
          type="button"
          className={`${styles.sign} ${negative ? styles.signMinus : ""}`}
          aria-label={negative ? "Make it points earned" : "Make it a deduction"}
          onClick={() => {
            const current = parse(text);
            if (current === null || current === 0) return;
            commit(String(-current));
          }}
        >
          {negative ? "−" : "+"}
        </button>
      ) : null}
      <Input
        className={styles.input}
        inputMode="decimal"
        enterKeyHint="done"
        value={text}
        placeholder={placeholder}
        aria-label={ariaLabel}
        onChange={(event) => commit(event.target.value)}
        onBlur={() => {
          const parsed = parse(text);
          if (parsed === null && !allowEmpty) setText(value == null ? "0" : String(value));
        }}
      />
    </div>
  );
}