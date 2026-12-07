import { useEffect, useRef, useState } from 'react';

type Job = { label: string; execute: () => Promise<void> };
const UNDO_SECONDS = 6;
const MESSAGE_MS = 1000;
const CANCELLED_MS = 1000;
export function useUndoDecision() {
  const [job, setJob] = useState<Job | null>(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(UNDO_SECONDS);
  const active = useRef(false);
  useEffect(() => {
    if (!job) return;
    let mounted = true;
    setSecondsLeft(UNDO_SECONDS);
    const started = Date.now();
    const tick = setInterval(() => { if (mounted) setSecondsLeft(Math.max(0, UNDO_SECONDS - Math.floor((Date.now() - started) / 1000))); }, 250);
    const timer = setTimeout(async () => {
      clearInterval(tick); if (mounted) setSecondsLeft(0);
      setSending(true);
      try { await job.execute(); if (mounted) setMessage('Decision recorded.'); }
      catch (failure) { if (mounted) setError(failure instanceof Error ? failure.message : 'The decision could not be saved. Try again.'); }
      finally { if (mounted) { active.current = false; setSending(false); setJob(null); } }
    }, UNDO_SECONDS * 1000);
    return () => { mounted = false; clearTimeout(timer); clearInterval(tick); };
  }, [job]);
  // 'Decision recorded' and 'Decision cancelled' clear themselves; errors stay.
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), message === 'Decision cancelled.' ? CANCELLED_MS : MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [message]);
  return {
    pending: job !== null, sending, message, error, secondsLeft, label: job?.label || '',
    schedule(label: string, execute: () => Promise<void>) {
      if (active.current) return;
      active.current = true; setError(''); setMessage(''); setJob({ label, execute });
    },
    cancel() {
      if (sending) return;
      active.current = false; setJob(null); setMessage('Decision cancelled.');
    },
  };
}
export function DecisionToast({ decision }: { decision: ReturnType<typeof useUndoDecision> }) {
  if (!decision.pending && !decision.message && !decision.error) return null;
  return <div className={`toast ${decision.error ? 'error' : ''}`} role={decision.error ? 'alert' : 'status'}>
    <span>{decision.error || (decision.pending ? decision.sending || decision.secondsLeft === 0 ? 'Recording decision…' : <>{decision.label} queued. Sending in <span aria-hidden="true">{decision.secondsLeft} second{decision.secondsLeft === 1 ? '' : 's'}</span><span className="visually-hidden">a few seconds</span>. </> : decision.message)}</span>
    {decision.pending && !decision.sending && <button type="button" onClick={decision.cancel}>Undo</button>}
  </div>;
}
