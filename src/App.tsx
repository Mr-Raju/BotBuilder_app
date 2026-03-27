import { useMemo, useState } from "react";
import { FlowEditor } from "./components/FlowEditor";
import type { MessengerChannel } from "./lib/botTypes";
import { DEFAULT_CHANNELS } from "./lib/botTypes";

const ALL_CHANNELS: MessengerChannel[] = [
  "LiveChat",
  "Whatsapp",
  "Facebook",
  "X",
  "WebWidget",
];

export default function App() {
  const [flowName, setFlowName] = useState("My bot flow");
  const [primarySource, setPrimarySource] = useState<MessengerChannel>("LiveChat");
  const [channels, setChannels] = useState<MessengerChannel[]>([...DEFAULT_CHANNELS]);
  const [status, setStatus] = useState<string | null>(null);

  const channelSet = useMemo(() => new Set(channels), [channels]);

  function toggleChannel(c: MessengerChannel) {
    setChannels((prev) => {
      const next = new Set(prev);
      if (next.has(c)) next.delete(c);
      else next.add(c);
      return Array.from(next);
    });
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-brand">
          <span className="app-logo">B</span>
          <div>
            <div className="app-title">Bot Builder</div>
            <div className="app-sub">Local canvas · export for messenger runtimes</div>
          </div>
        </div>

        <label className="app-field">
          <span>Flow name</span>
          <input
            className="input input--header"
            value={flowName}
            onChange={(e) => setFlowName(e.target.value)}
            placeholder="e.g. Support triage"
          />
        </label>

        <label className="app-field">
          <span>Primary source (engine JSON)</span>
          <select
            className="input input--header"
            value={primarySource}
            onChange={(e) => setPrimarySource(e.target.value as MessengerChannel)}
          >
            {ALL_CHANNELS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <div className="app-channels">
          <span className="app-channels__label">Channels</span>
          <div className="app-channels__pills">
            {ALL_CHANNELS.map((c) => (
              <button
                key={c}
                type="button"
                className={`pill${channelSet.has(c) ? " pill--on" : ""}`}
                onClick={() => toggleChannel(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </header>

      {status ? <div className="app-toast">{status}</div> : null}

      <main className="app-main">
        <FlowEditor
          flowName={flowName}
          source={primarySource}
          channels={channels}
          onStatus={setStatus}
        />
      </main>
    </div>
  );
}
