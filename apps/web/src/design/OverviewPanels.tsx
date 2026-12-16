import type { Snapshot } from "../data";
import { Panel, ugxShort } from "./PageParts";

/** Only loaded, authorised snapshot rows contribute; these are not organisation-wide totals. */
export function OverviewPanels({ data, showAssets, showFinance, onAssets, onFinance }: {
  data: Snapshot; showAssets: boolean; showFinance: boolean; onAssets: () => void; onFinance: () => void;
}) {
  const assets = data.records.filter(record => record.module === "portfolio");
  const categories = new Map<string, number>(), conditions = new Map<string, number>();
  for (const asset of assets) {
    const category = asset.data.asset_class || "Unclassified";
    categories.set(category, (categories.get(category) || 0) + 1);
    if (asset.data.condition) conditions.set(asset.data.condition, (conditions.get(asset.data.condition) || 0) + 1);
  }
  let offset = 0;
  const budget = data.projects.reduce((sum, project) => sum + project.budget_ugx, 0);
  const actual = data.projects.reduce((sum, project) => sum + project.actual_ugx, 0);
  if (!showAssets && !showFinance) return null;
  return <div className="family-panels">
    {showAssets && <Panel solid id="overview-portfolio" title="Asset portfolio" action={<button onClick={onAssets}>Open assets</button>}>
      <p className="muted">Loaded authorised portfolio records, grouped by category.</p>
      {assets.length ? <>
        <div className="portfolio-chart">
          <svg viewBox="0 0 120 120" role="img" aria-label={`Portfolio: ${[...categories].map(([name, count]) => `${name} ${count}`).join(", ")}`}>
            {[...categories].map(([name, count], index) => {
              const start = offset; offset += count / assets.length * 100;
              return <circle key={name} className={`portfolio-series series-${index % 6}`} cx="60" cy="60" r="46" pathLength="100" strokeDasharray={`${count / assets.length * 100} 100`} strokeDashoffset={-start} />;
            })}
          </svg>
          <ul>{[...categories].map(([name, count]) => <li key={name}>{name}: <strong>{count}</strong></li>)}</ul>
        </div>
        <h3>Locations</h3><ul>{assets.slice(0, 8).map(asset => <li key={asset.id}>{asset.title}: {asset.data.location || "Location not recorded"}</li>)}</ul>
      </> : <p>No portfolio records are available in this snapshot. Open assets to view the register or add an authorised record.</p>}
    </Panel>}
    {showAssets && conditions.size > 0 && <Panel solid id="overview-condition" title="Asset condition">
      <ul>{[...conditions].map(([condition, count]) => <li key={condition}><span className="status">{condition}</span> {count}</li>)}</ul>
      <p className="muted">Only assets with a recorded condition are included.</p>
    </Panel>}
    {showFinance && <Panel solid id="overview-finance" title="Finance snapshot" action={<button onClick={onFinance}>Open finance</button>}>
      <p>Budget and recorded cost of loaded authorised projects. Cash balances and payment confirmation remain in Finance.</p>
      {data.projects.length ? <>
        {budget > 0 && <><p>{Math.round(actual / budget * 100)}% of project budget recorded</p><progress value={Math.min(actual, budget)} max={budget} aria-label="Recorded project cost against budget" /></>}
        <div className="table-wrap" role="region" aria-label="Project financial context" tabIndex={0}><table><caption>Project financial context</caption><tbody><tr><th scope="row">Budget</th><td>{budget ? ugxShort(budget) : "Not recorded"}</td></tr><tr><th scope="row">Recorded cost</th><td>{ugxShort(actual)}</td></tr></tbody></table></div>
      </> : <p>No authorised project financial records are available yet.</p>}
    </Panel>}
  </div>;
}
