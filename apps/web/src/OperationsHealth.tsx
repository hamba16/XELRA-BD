import type { Backend } from "./data";
import { ApprovalHealth } from "./RequestWorkspace";
import { LoadState, useRpc } from "./workflow-ui";

interface HealthReading {
  backup_ok: boolean;
  keepalive_ok: boolean;
  restore_drill_ok: boolean;
  meters: { kind: string; ratio: number; stale: boolean; critical: boolean; warning: boolean }[];
}

export function OperationsHealth({ backend }: { backend: Backend }) {
  const health = useRpc<HealthReading>(backend, "health");
  return <section className="form-panel" aria-labelledby="health-heading">
    <h2 id="health-heading">Operations health</h2>
    <LoadState {...health} />
    {health.data && <>
      <ApprovalHealth backend={backend} />
      {([
        ["Backup", health.data.backup_ok],
        ["Keepalive", health.data.keepalive_ok],
        ["Restore drill", health.data.restore_drill_ok],
      ] as const).map(([name, ok]) => <p key={name} className={ok ? "good" : "error"}>
        <span aria-hidden="true">{ok ? "✓" : "!"}</span> {name}: {ok ? "Recent success" : "Needs attention"}
      </p>)}
      {health.data.meters.map(meter => <p key={meter.kind}>
        <span aria-hidden="true">{meter.stale || meter.critical || meter.warning ? "!" : "✓"}</span>{" "}
        {meter.kind.replaceAll("_", " ")} · {Math.round(meter.ratio * 100)}% · {meter.stale ? "Stale measurement" : meter.critical ? "Critical" : meter.warning ? "Warning" : "Within capacity"}
      </p>)}
    </>}
  </section>;
}
