import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "./Button";
import { Input } from "./Input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./Dialog";
import { postChangePin } from "../endpoints/auth/change_POST.schema";
import { toast } from "../helpers/toast";
import styles from "./ChangePinDialog.module.css";

/** Change the judge PIN. Every other phone has to type the new one. */
export function ChangePinDialog({ open, onOpenChange, className }: { open: boolean; onOpenChange: (open: boolean) => void; className?: string }) {
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setCurrentPin("");
      setNewPin("");
      setConfirm("");
      setProblem(null);
    }
  }, [open]);

  const change = useMutation({
    mutationFn: () => postChangePin({ currentPin, newPin: newPin.trim() }),
    onSuccess: () => {
      onOpenChange(false);
      toast.success("PIN changed", { description: "Other phones need the new PIN." });
    },
    onError: (err) => setProblem(err.message),
  });

  const field = (label: string, value: string, set: (value: string) => void) => (
    <label className={styles.field}>
      <span>{label}</span>
      <Input
        className={styles.input}
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={32}
        value={value}
        onChange={(event) => {
          set(event.target.value);
          setProblem(null);
        }}
      />
    </label>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={className}>
        <DialogHeader>
          <DialogTitle>Change judge PIN</DialogTitle>
          <DialogDescription>Every other phone is locked and needs the new PIN.</DialogDescription>
        </DialogHeader>
        <form
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault();
            if (newPin.trim().length < 4) return setProblem("Use at least 4 characters for the new PIN.");
            if (newPin.trim() !== confirm.trim()) return setProblem("The two new PINs are not the same.");
            change.mutate();
          }}
        >
          {field("Current PIN", currentPin, setCurrentPin)}
          {field("New PIN", newPin, setNewPin)}
          {field("New PIN again", confirm, setConfirm)}
          {problem ? <p className={styles.error} role="alert">{problem}</p> : null}
          <DialogFooter>
            <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" size="lg" disabled={!currentPin || !newPin || !confirm || change.isPending}>
              {change.isPending ? "Changing…" : "Change PIN"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}