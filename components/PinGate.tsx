import { useEffect, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock, ShieldCheck } from "lucide-react";
import { Button } from "./Button";
import { Input } from "./Input";
import { Spinner } from "./Spinner";
import { useRealtimeClient } from "./FlootRealtimeProvider";
import { getSession } from "../endpoints/auth/session_GET.schema";
import { postUnlock } from "../endpoints/auth/unlock_POST.schema";
import { postSetupPin } from "../endpoints/auth/setup_POST.schema";
import styles from "./PinGate.module.css";

export const judgeSessionKey = ["judge-session"] as const;

function PinInput({ value, onChange, label, invalid, autoFocus }: { value: string; onChange: (value: string) => void; label: string; invalid?: boolean; autoFocus?: boolean }) {
  return (
    <Input
      className={styles.pin}
      type="password"
      inputMode="numeric"
      autoComplete="off"
      autoFocus={autoFocus}
      maxLength={32}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={label}
      aria-invalid={invalid}
      placeholder={label}
    />
  );
}

/**
 * Shows the judge PIN screen until this phone has typed the right PIN.
 * The first time the app is opened it asks for a PIN to be chosen instead.
 */
export function PinGate({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const realtime = useRealtimeClient();
  const session = useQuery({ queryKey: judgeSessionKey, queryFn: () => getSession(), staleTime: Infinity, retry: 1 });
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  // If the PIN is changed while a phone is open, its next request is refused: show the PIN screen again.
  useEffect(
    () =>
      queryClient.getQueryCache().subscribe((event) => {
        const message = event.query.state.error?.message ?? "";
        if (event.type === "updated" && message.includes("judge PIN") && event.query.queryKey[0] !== judgeSessionKey[0]) {
          void queryClient.invalidateQueries({ queryKey: judgeSessionKey });
        }
      }),
    [queryClient],
  );

  const unlocked = async () => {
    setPin("");
    setConfirm("");
    setProblem(null);
    queryClient.setQueryData(judgeSessionKey, { pinSet: true, unlocked: true });
    void realtime.connect();
    await queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] !== judgeSessionKey[0] });
  };

  const unlock = useMutation({
    mutationFn: (value: string) => postUnlock({ pin: value }),
    onSuccess: unlocked,
    onError: (err) => setProblem(err.message),
  });
  const setup = useMutation({
    mutationFn: (value: string) => postSetupPin({ pin: value }),
    onSuccess: unlocked,
    onError: (err) => {
      setProblem(err.message);
      void queryClient.invalidateQueries({ queryKey: judgeSessionKey });
    },
  });

  if (session.data?.unlocked) return <>{children}</>;

  const choosing = session.data && !session.data.pinSet;
  const busy = unlock.isPending || setup.isPending;

  return (
    <div className={styles.screen}>
      <div className={styles.panel}>
        <span className={styles.mark} aria-hidden="true">R</span>
        <h1 className={styles.title}>Rodeo Scorecard</h1>
        {session.isPending ? (
          <Spinner />
        ) : session.error ? (
          <>
            <p className={styles.note}>{session.error.message}</p>
            <Button variant="outline" size="lg" onClick={() => session.refetch()}>Try again</Button>
          </>
        ) : choosing ? (
          <form
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault();
              if (pin.trim().length < 4) return setProblem("Use at least 4 characters.");
              if (pin.trim() !== confirm.trim()) return setProblem("The two PINs are not the same.");
              setup.mutate(pin.trim());
            }}
          >
            <p className={styles.note}>
              <ShieldCheck size={15} /> Choose the judge PIN
            </p>
            <p className={styles.small}>Judges type it once on each phone. Give it only to your judges. You can change it later.</p>
            <PinInput value={pin} onChange={(value) => { setPin(value); setProblem(null); }} label="New PIN" invalid={Boolean(problem)} autoFocus />
            <PinInput value={confirm} onChange={(value) => { setConfirm(value); setProblem(null); }} label="Type it again" invalid={Boolean(problem)} />
            {problem ? <p className={styles.error} role="alert">{problem}</p> : null}
            <Button type="submit" size="lg" className={styles.button} disabled={!pin.trim() || !confirm.trim() || busy}>
              {setup.isPending ? "Saving…" : "Set PIN"}
            </Button>
          </form>
        ) : (
          <form
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault();
              if (pin.trim()) unlock.mutate(pin);
            }}
          >
            <p className={styles.note}>
              <Lock size={14} /> Enter the judge PIN to see and enter scores.
            </p>
            <PinInput value={pin} onChange={(value) => { setPin(value); setProblem(null); }} label="PIN" invalid={Boolean(problem)} autoFocus />
            {problem ? <p className={styles.error} role="alert">{problem}</p> : null}
            <Button type="submit" size="lg" className={styles.button} disabled={!pin.trim() || busy}>
              {unlock.isPending ? "Checking…" : "Unlock"}
            </Button>
            <p className={styles.small}>This phone stays unlocked for 30 days.</p>
          </form>
        )}
      </div>
    </div>
  );
}