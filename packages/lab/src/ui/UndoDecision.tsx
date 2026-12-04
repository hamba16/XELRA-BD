import { useEffect, useRef, useState } from 'react';

type Job = { label: string; execute: () => Promise<void> };
export function useUndoDecision() {
  const [job, setJob] = useState<Job | null>(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const active = useRef(false);
  useEffect(() => {
    if (!job) return;
    let mounted = true;
    const timer = setTimeout(async () => {
      setSending(true);
      try { await job.execute(); if (mounted) setMessage('Decision recorded.'); }
      catch (failure) { if (mounted) setError(failure instanceof Error ? failure.message : 'The decision could not be saved. Try again.'); }
      finally { if (mounted) { active.current = false; setSending(false); setJob(null); } }
    }, 6000);
    return () => { mounted = false; clearTimeout(timer); };
  }, [job]);
  return {
    pending: job !== null, sending, message, error, label: job?.label || '',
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
    <span>{decision.error || (decision.pending ? decision.sending ? 'Recording decision…' : `${decision.label} queued. Sending in six seconds.` : decision.message)}</span>
    {decision.pending && !decision.sending && <button type="button" onClick={decision.cancel}>Undo</button>}
  </div>;
}
