import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { WorkbenchTabs } from '../../../apps/web/src/design/WorkbenchTabs';
import '../../../apps/web/src/style.css';

function Example() {
  const [value, setValue] = useState('draft'), [allowed, setAllowed] = useState(true), [scope, setScope] = useState(0), [empty, setEmpty] = useState(false);
  const [changes, setChanges] = useState(0);
  return <main><h1>Workbench interaction fixture</h1>
    <div className="actions"><button onClick={() => setAllowed(v => !v)}>Toggle permission</button><button onClick={() => setScope(v => v + 1)}>Change profile</button><button onClick={() => setEmpty(v => !v)}>Toggle empty</button></div>
    <p>Activations: {changes}</p>
    <WorkbenchTabs key={scope} label="Test workbench" value={value} onChange={next => { setValue(next); setChanges(v => v + 1); }} tabs={empty ? [] : [
      { value: 'draft', label: 'Draft', count: 0, status: 'Saved locally', content: <label>Draft note<input /></label> },
      { value: 'disabled', label: 'Unavailable', disabled: true, content: <p>Disabled content must not mount</p> },
      ...(allowed ? [{ value: 'records', label: 'Authorised records', content: <label>Record filter<input /></label> }] : []),
      { value: 'activity', label: 'Activity and recorded changes', content: <p>Activity panel</p> },
      { value: 'evidence', label: 'Documents and evidence', content: <p>Evidence panel</p> },
    ]} />
  </main>;
}
createRoot(document.getElementById('fixture')!).render(<Example />);
