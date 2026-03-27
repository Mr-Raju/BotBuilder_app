import { nanoid } from "nanoid";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Edge, Node } from "@xyflow/react";
import { channelPreviewBanner, splitButtonsForPreview } from "../lib/channelPreview";
import { toBotEngineJson } from "../lib/exportEngine";
import {
  getButtonTarget,
  getDefaultTarget,
  getNodeById,
  interpolateVars,
} from "../lib/previewGraph";
import type { BotNodeData, BotNodeType, MessengerChannel } from "../lib/botTypes";

type TranscriptItem =
  | { id: string; role: "bot"; variant: "text"; text: string }
  | {
      id: string;
      role: "bot";
      variant: "media";
      url: string;
      mediaType: string;
      caption?: string;
    }
  | { id: string; role: "bot"; variant: "system"; text: string }
  | { id: string; role: "user"; text: string };

type Pending =
  | { kind: "none" }
  | { kind: "continue"; nextId: string }
  | { kind: "buttons"; nodeId: string }
  | { kind: "text"; nodeId: string }
  | { kind: "ended"; message?: string };

type BotTranscriptIn =
  | { role: "bot"; variant: "text"; text: string }
  | {
      role: "bot";
      variant: "media";
      url: string;
      mediaType: string;
      caption?: string;
    }
  | { role: "bot"; variant: "system"; text: string };

const ALL_PREVIEW_SOURCES: MessengerChannel[] = [
  "LiveChat",
  "Whatsapp",
  "Facebook",
  "X",
  "WebWidget",
];

function headerClassForSource(c: MessengerChannel): string {
  switch (c) {
    case "Whatsapp":
      return "flow-preview__header flow-preview__header--wa";
    case "Facebook":
      return "flow-preview__header flow-preview__header--fb";
    case "X":
      return "flow-preview__header flow-preview__header--x";
    case "WebWidget":
      return "flow-preview__header flow-preview__header--web";
    default:
      return "flow-preview__header flow-preview__header--lc";
  }
}

export type FlowPreviewPanelProps = {
  nodes: Node<BotNodeData, BotNodeType>[];
  edges: Edge[];
  startNodeId: string;
  flowChannels: MessengerChannel[];
  /** Bumps when a save succeeds so preview can reset to match disk. */
  saveEpoch: number;
  onStatus: (msg: string | null) => void;
};

export function FlowPreviewPanel({
  nodes,
  edges,
  startNodeId,
  flowChannels,
  saveEpoch,
  onStatus,
}: FlowPreviewPanelProps) {
  const sourceOptions = useMemo(() => {
    const set = new Set(flowChannels.length ? flowChannels : ALL_PREVIEW_SOURCES);
    ALL_PREVIEW_SOURCES.forEach((s) => set.add(s));
    return ALL_PREVIEW_SOURCES.filter((s) => set.has(s));
  }, [flowChannels]);

  const [previewSource, setPreviewSource] = useState<MessengerChannel>(
    () => sourceOptions[0] ?? "LiveChat",
  );

  useEffect(() => {
    if (!sourceOptions.includes(previewSource)) {
      setPreviewSource(sourceOptions[0] ?? "LiveChat");
    }
  }, [sourceOptions, previewSource]);

  const [items, setItems] = useState<TranscriptItem[]>([]);
  const [vars, setVars] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<Pending>({ kind: "none" });
  const varsRef = useRef(vars);
  useEffect(() => {
    varsRef.current = vars;
  }, [vars]);

  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  useEffect(() => {
    nodesRef.current = nodes;
    edgesRef.current = edges;
  }, [nodes, edges]);

  const presentNode = useCallback((id: string, v: Record<string, string>) => {
    const node = getNodeById(nodesRef.current, id);
    if (!node) {
      setPending({ kind: "ended", message: "Unknown node in flow" });
      return;
    }

    const newParts: TranscriptItem[] = [];
    const push = (p: BotTranscriptIn) => {
      newParts.push({ ...p, id: nanoid(8) } as TranscriptItem);
    };

    switch (node.type) {
      case "botText":
        push({
          role: "bot",
          variant: "text",
          text: interpolateVars(node.data.text ?? "", v),
        });
        break;
      case "botMedia":
        push({
          role: "bot",
          variant: "media",
          url: node.data.mediaUrl ?? "",
          mediaType: node.data.mediaType ?? "image",
          caption: node.data.fileName,
        });
        break;
      case "botApi":
        push({
          role: "bot",
          variant: "system",
          text: `API: ${node.data.apiMethod?.trim() || "DUMMY_BOT_API"}`,
        });
        break;
      case "botButtons": {
        const prompt = interpolateVars(node.data.prompt ?? node.data.text ?? "", v);
        if (prompt) push({ role: "bot", variant: "text", text: prompt });
        setItems((prev) => [...prev, ...newParts]);
        if (node.data.closeSession) {
          setPending({ kind: "ended" });
          return;
        }
        setPending({ kind: "buttons", nodeId: node.id });
        return;
      }
      case "botTextInput": {
        const prompt = interpolateVars(node.data.prompt ?? node.data.text ?? "", v);
        if (prompt) push({ role: "bot", variant: "text", text: prompt });
        setItems((prev) => [...prev, ...newParts]);
        if (node.data.closeSession) {
          setPending({ kind: "ended" });
          return;
        }
        setPending({ kind: "text", nodeId: node.id });
        return;
      }
    }

    setItems((prev) => [...prev, ...newParts]);

    if (node.data.closeSession) {
      setPending({ kind: "ended" });
      return;
    }

    const next = getDefaultTarget(edgesRef.current, node.id);
    if (next) {
      setPending({ kind: "continue", nextId: next });
    } else {
      setPending({ kind: "ended", message: "End of path (no default link)" });
    }
  }, []);

  const restart = useCallback(() => {
    setItems([]);
    setVars({});
    setPending({ kind: "none" });
    if (!getNodeById(nodesRef.current, startNodeId)) {
      setPending({ kind: "ended", message: "Invalid start node" });
      return;
    }
    presentNode(startNodeId, {});
  }, [startNodeId, presentNode]);

  useEffect(() => {
    restart();
  }, [startNodeId, saveEpoch, restart]);

  const onContinue = useCallback(() => {
    if (pending.kind !== "continue") return;
    const nextId = pending.nextId;
    setPending({ kind: "none" });
    presentNode(nextId, varsRef.current);
  }, [pending, presentNode]);

  const onButtonClick = useCallback(
    (nodeId: string, idx: number, label: string) => {
      setItems((prev) => [...prev, { id: nanoid(8), role: "user", text: label }]);
      const next = getButtonTarget(edgesRef.current, nodeId, idx);
      setPending({ kind: "none" });
      if (next) presentNode(next, varsRef.current);
      else setPending({ kind: "ended", message: "No edge from this button" });
    },
    [presentNode],
  );

  const [draftInput, setDraftInput] = useState("");

  const onSubmitText = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (pending.kind !== "text") return;
      const node = getNodeById(nodesRef.current, pending.nodeId);
      if (!node) return;
      const label = (node.data.inputLabel ?? "TS_INPUT").trim() || "TS_INPUT";
      const value = draftInput.trim() || "(empty)";
      const nextVars = { ...vars, [label]: value };
      setVars(nextVars);
      setItems((prev) => [...prev, { id: nanoid(8), role: "user", text: value }]);
      setDraftInput("");
      const next = getDefaultTarget(edgesRef.current, pending.nodeId);
      setPending({ kind: "none" });
      if (next) presentNode(next, nextVars);
      else setPending({ kind: "ended", message: "No link after text input" });
    },
    [pending, draftInput, vars, presentNode],
  );

  const copyForSource = useCallback(async () => {
    const engine = toBotEngineJson(
      nodesRef.current,
      edgesRef.current,
      startNodeId,
      previewSource,
    );
    const text = JSON.stringify(engine, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      onStatus(`Copied botEngine JSON (source: ${previewSource})`);
    } catch {
      onStatus("Could not copy to clipboard");
    }
    setTimeout(() => onStatus(null), 3000);
  }, [onStatus, previewSource, startNodeId]);

  const banner = channelPreviewBanner(previewSource);
  const buttonsNode =
    pending.kind === "buttons" ? getNodeById(nodes, pending.nodeId) : null;
  const { primary, overflow } = buttonsNode?.data.buttons?.length
    ? splitButtonsForPreview(buttonsNode.data.buttons, previewSource)
    : { primary: [], overflow: [] };

  return (
    <section className="flow-preview" aria-label="Flow preview">
      <div className="flow-preview__toolbar">
        <div className="flow-preview__toolbar-row">
          <span className="flow-preview__label">Preview as source</span>
          <select
            className="input input--compact"
            value={previewSource}
            onChange={(e) => setPreviewSource(e.target.value as MessengerChannel)}
          >
            {sourceOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn--ghost btn--sm" onClick={restart}>
            Restart
          </button>
        </div>
        <div className="flow-preview__toolbar-row flow-preview__toolbar-row--actions">
          <button type="button" className="btn btn--secondary btn--sm" onClick={copyForSource}>
            Copy engine JSON for this source
          </button>
        </div>
        {banner ? <p className="flow-preview__banner">{banner}</p> : null}
      </div>

      <div className={`flow-preview__frame ${headerClassForSource(previewSource)}`}>
        <div className="flow-preview__header-inner">
          <span className="flow-preview__header-title">Preview · {previewSource}</span>
          <span className="flow-preview__header-sub">Before copying JSON, walk the flow here</span>
        </div>
        <div className="flow-preview__thread">
          {items.length === 0 && pending.kind === "none" ? (
            <p className="flow-preview__empty">Loading preview…</p>
          ) : null}
          {items.map((m) => {
            if (m.role === "user") {
              return (
                <div key={m.id} className="flow-preview__bubble flow-preview__bubble--user">
                  {m.text}
                </div>
              );
            }
            if (m.variant === "text") {
              return (
                <div key={m.id} className="flow-preview__bubble flow-preview__bubble--bot">
                  {m.text}
                </div>
              );
            }
            if (m.variant === "system") {
              return (
                <div key={m.id} className="flow-preview__bubble flow-preview__bubble--system">
                  {m.text}
                </div>
              );
            }
            return (
              <div key={m.id} className="flow-preview__bubble flow-preview__bubble--bot">
                {m.mediaType === "image" && m.url ? (
                  <img className="flow-preview__img" src={m.url} alt={m.caption ?? ""} />
                ) : (
                  <span className="flow-preview__media-fallback">
                    [{m.mediaType}] {m.caption ?? (m.url || "No URL")}
                  </span>
                )}
              </div>
            );
          })}

          {pending.kind === "continue" ? (
            <div className="flow-preview__actions">
              <button type="button" className="btn btn--sm" onClick={onContinue}>
                Continue
              </button>
            </div>
          ) : null}

          {pending.kind === "buttons" && buttonsNode ? (
            <div className="flow-preview__actions flow-preview__actions--wrap">
              {primary.map((b, idx) => {
                const realIdx = buttonsNode.data.buttons!.findIndex((x) => x.id === b.id);
                const i = realIdx >= 0 ? realIdx : idx;
                return (
                  <button
                    key={b.id}
                    type="button"
                    className="btn btn--preview-chip"
                    onClick={() => onButtonClick(buttonsNode.id, i, b.label)}
                  >
                    {b.label}
                  </button>
                );
              })}
              {overflow.length > 0 ? (
                <div className="flow-preview__overflow">
                  <span className="flow-preview__overflow-label">Also defined (may be text in some channels):</span>
                  <ul>
                    {overflow.map((b) => (
                      <li key={b.id}>{b.label}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}

          {pending.kind === "text" ? (
            <form className="flow-preview__form" onSubmit={onSubmitText}>
              <input
                className="input"
                value={draftInput}
                onChange={(e) => setDraftInput(e.target.value)}
                placeholder="Type a reply…"
                aria-label="Preview text reply"
              />
              <button type="submit" className="btn btn--sm">
                Send
              </button>
            </form>
          ) : null}

          {pending.kind === "ended" ? (
            <p className="flow-preview__ended">
              {pending.message ? pending.message : "Session step complete or closed."}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
