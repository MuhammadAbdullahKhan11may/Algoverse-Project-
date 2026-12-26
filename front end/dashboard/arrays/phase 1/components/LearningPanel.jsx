import { useState } from 'react';
import { CodeXml, ListOrdered } from 'lucide-react';
import CodeViewer from './CodeViewer.jsx';
import ExecutionSteps from './ExecutionSteps.jsx';

const TABS = [
  { id: 'steps', label: 'Execution Steps', Icon: ListOrdered },
  { id: 'cpp', label: 'C++ Code', Icon: CodeXml },
  { id: 'python', label: 'Python Code', Icon: CodeXml },
];

/* Permanent right-hand panel. All tabs read the same execution state.
   `tabs` replaces the default tabs, and `views` ({ tab id: element }) holds the content of tabs that are neither steps nor code.
   `tab` / `onTabChange` are optional: a workspace passes them to remember the open tab. */
export default function LearningPanel({
  traversal, code, emptyMessage = 'Generate an array to see its execution steps and code.', tab: tabProp, onTabChange, tabs = TABS, views = {},
}) {
  const [localTab, setLocalTab] = useState('steps');
  const tab = tabProp ?? localTab;
  const setTab = onTabChange ?? setLocalTab;
  const { state, states, seek } = traversal;

  return (
    <aside className="dash-learn" aria-label="Learning panel">
      <div className="learn-tabs" role="tablist" aria-label="Learning panel views">
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`learn-tab-${id}`}
            aria-selected={tab === id}
            aria-controls="learn-tabpanel"
            className={`learn-tab${tab === id ? ' is-active' : ''}`}
            onClick={() => setTab(id)}
          >
            <Icon aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      <div className="learn-body" id="learn-tabpanel" role="tabpanel" aria-labelledby={`learn-tab-${tab}`}>
        {views[tab] ? views[tab] : !state ? (
          <p className="learn-empty">{emptyMessage}</p>
        ) : tab === 'steps' ? (
          <ExecutionSteps state={state} states={states} onSeek={seek} />
        ) : (
          <CodeViewer key={tab} language={tab} code={code[tab]} state={state} />
        )}
      </div>
    </aside>
  );
}
