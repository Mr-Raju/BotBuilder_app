import { nanoid } from "nanoid";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlowProvider,
  addEdge,
  useNodesState,
  useEdgesState,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type OnSelectionChangeParams,
  type XYPosition,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type {
  BotButton,
  BotNodeData,
  BotNodeType,
  MessengerChannel,
} from "../lib/botTypes";
import { toBotEngineJson } from "../lib/exportEngine";
import { openFlowJson, saveFlowJson } from "../lib/flowFileBridge";
import { BotApiNode } from "./nodes/BotApiNode";
import { BotButtonsNode } from "./nodes/BotButtonsNode";
import { BotMediaNode } from "./nodes/BotMediaNode";
import { BotTextInputNode } from "./nodes/BotTextInputNode";
import { BotTextNode } from "./nodes/BotTextNode";
import { FlowPreviewPanel } from "./FlowPreviewPanel";

const nodeTypes = {
  botText: BotTextNode,
  botMedia: BotMediaNode,
  botButtons: BotButtonsNode,
  botTextInput: BotTextInputNode,
  botApi: BotApiNode,
};

const PALETTE_TYPES = Object.keys(nodeTypes) as BotNodeType[];

function makeNode(type: BotNodeType, id: string, position: XYPosition): Node<BotNodeData, BotNodeType> {
  const base = { id, type, position, data: { label: "" } as BotNodeData };
  switch (type) {
    case "botText":
      return {
        ...base,
        data: { label: "Text", text: "Your message here…" },
      };
    case "botMedia":
      return {
        ...base,
        data: {
          label: "Media",
          mediaType: "image",
          mediaUrl: "https://example.com/photo.jpg",
          fileName: "photo.jpg",
        },
      };
    case "botButtons":
      return {
        ...base,
        data: {
          label: "Choices",
          prompt: "Pick an option:",
          buttons: [
            { id: nanoid(6), label: "Yes" },
            { id: nanoid(6), label: "No" },
          ],
        },
      };
    case "botTextInput":
      return {
        ...base,
        data: {
          label: "Ask user",
          prompt: "What is your name?",
          inputLabel: "USER_NAME",
        },
      };
    case "botApi":
      return {
        ...base,
        data: { label: "API call", apiMethod: "MY_BOT_API" },
      };
    default:
      return { ...base, data: { label: "Text", text: "" } };
  }
}

function PaletteItem({
  type,
  title,
  subtitle,
}: {
  type: BotNodeType;
  title: string;
  subtitle: string;
}) {
  const onDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData("application/bot-node", type);
    e.dataTransfer.effectAllowed = "move";
  };

  return (
    <div className="palette-item" draggable onDragStart={onDragStart}>
      <div className="palette-item__title">{title}</div>
      <div className="palette-item__sub">{subtitle}</div>
    </div>
  );
}

type FlowEditorInnerProps = {
  flowName: string;
  source: MessengerChannel;
  channels: MessengerChannel[];
  onStatus: (msg: string | null) => void;
};

function FlowEditorInner({ flowName, source, channels, onStatus }: FlowEditorInnerProps) {
  const startIdRef = useRef(nanoid(10));
  const [startNodeId, setStartNodeId] = useState(() => startIdRef.current);

  const initialNodes = useMemo((): Node<BotNodeData, BotNodeType>[] => {
    const sid = startIdRef.current;
    return [
      {
        id: sid,
        type: "botText",
        position: { x: 140, y: 60 },
        data: { label: "Start", text: "Welcome — connect this card to build your bot flow." },
      },
    ];
  }, []);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selectedId, setSelectedId] = useState<string | null>(startNodeId);
  const [saveEpoch, setSaveEpoch] = useState(0);

  const { screenToFlowPosition } = useReactFlow();

  const selected = useMemo(
    () => nodes.find((n) => n.id === selectedId) ?? null,
    [nodes, selectedId],
  );

  const updateSelectedData = useCallback(
    (patch: Partial<BotNodeData>) => {
      if (!selectedId) return;
      setNodes((nds) =>
        nds.map((n) =>
          n.id === selectedId ? { ...n, data: { ...n.data, ...patch } } : n,
        ),
      );
    },
    [selectedId, setNodes],
  );

  const onConnect = useCallback(
    (c: Connection) => setEdges((eds) => addEdge({ ...c, animated: true }, eds)),
    [setEdges],
  );

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const raw = e.dataTransfer.getData("application/bot-node") as BotNodeType;
      if (!raw || !PALETTE_TYPES.includes(raw)) return;
      const position = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      const id = nanoid(10);
      setNodes((nds) => [...nds, makeNode(raw, id, position)]);
      onStatus(`Added ${raw}`);
      setTimeout(() => onStatus(null), 2000);
    },
    [screenToFlowPosition, setNodes, onStatus],
  );

  const onSelectionChange = useCallback((p: OnSelectionChangeParams) => {
    const first = p.nodes[0] as Node<BotNodeData, BotNodeType> | undefined;
    setSelectedId(first?.id ?? null);
  }, []);

  const exportJson = useCallback(() => {
    const engine = toBotEngineJson(nodes, edges, startNodeId, source);
    const doc = {
      exportedAt: new Date().toISOString(),
      name: flowName,
      messengerChannels: channels,
      flow: {
        version: 1 as const,
        name: flowName,
        source,
        channels,
        startNodeId,
        nodes,
        edges,
      },
      botEngine: engine,
    };
    return JSON.stringify(doc, null, 2);
  }, [channels, edges, flowName, nodes, source, startNodeId]);

  const saveToDisk = useCallback(async () => {
    const content = exportJson();
    try {
      const res = await saveFlowJson(flowName, content);
      if (res.ok && res.path) {
        setSaveEpoch((n) => n + 1);
        onStatus(`Saved ${res.path}`);
      } else onStatus("Save cancelled");
    } catch {
      onStatus("Save failed — try again or use a different browser");
    }
    setTimeout(() => onStatus(null), 4000);
  }, [exportJson, flowName, onStatus]);

  const loadFromDisk = useCallback(async () => {
    let res: Awaited<ReturnType<typeof openFlowJson>>;
    try {
      res = await openFlowJson();
    } catch {
      onStatus("Open failed — try again or use Chrome/Edge for file pickers");
      setTimeout(() => onStatus(null), 4000);
      return;
    }
    if (!res.ok || !res.content) {
      onStatus("Open cancelled");
      setTimeout(() => onStatus(null), 2500);
      return;
    }
    try {
      const parsed = JSON.parse(res.content) as {
        flow?: {
          startNodeId?: string;
          nodes?: Node<BotNodeData, BotNodeType>[];
          edges?: Edge[];
        };
      };
      const f = parsed.flow;
      if (!f?.nodes?.length) throw new Error("Missing flow.nodes");
      setNodes(f.nodes);
      setEdges(f.edges ?? []);
      setStartNodeId(f.startNodeId ?? f.nodes[0]!.id);
      setSelectedId(f.startNodeId ?? f.nodes[0]!.id);
      onStatus(`Loaded ${res.path}`);
    } catch (err) {
      onStatus(err instanceof Error ? err.message : "Invalid JSON");
    }
    setTimeout(() => onStatus(null), 4000);
  }, [onStatus, setEdges, setNodes]);

  const copyEngine = useCallback(async () => {
    const engine = toBotEngineJson(nodes, edges, startNodeId, source);
    const text = JSON.stringify(engine, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      onStatus("Bot Engine JSON copied to clipboard");
    } catch {
      onStatus("Could not copy to clipboard");
    }
    setTimeout(() => onStatus(null), 2500);
  }, [edges, nodes, onStatus, source, startNodeId]);

  return (
    <div className="flow-shell">
      <aside className="flow-palette">
        <div className="flow-palette__head">Blocks</div>
        <p className="flow-palette__hint">Drag onto the canvas. One interactive block per step (per your Confluence spec).</p>
        <PaletteItem type="botText" title="Text" subtitle="Display message" />
        <PaletteItem type="botMedia" title="Media" subtitle="Image / video / audio URL" />
        <PaletteItem type="botButtons" title="Buttons" subtitle="Quick replies → branch edges" />
        <PaletteItem type="botTextInput" title="Text input" subtitle="Free text → variable" />
        <PaletteItem type="botApi" title="API" subtitle="Backend / integration step" />
      </aside>

      <div className="flow-center">
        <div className="flow-canvas-wrap" onDrop={onDrop} onDragOver={onDragOver}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onSelectionChange={onSelectionChange}
            nodeTypes={nodeTypes}
            fitView
            proOptions={{ hideAttribution: true }}
            deleteKeyCode={["Backspace", "Delete"]}
          >
            <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="rgba(255,255,255,0.12)" />
            <Controls className="bot-controls" />
            <MiniMap
              className="bot-minimap"
              maskColor="rgba(9,9,11,0.85)"
              nodeColor={() => "#3f3f46"}
            />
          </ReactFlow>
        </div>
        <FlowPreviewPanel
          nodes={nodes}
          edges={edges}
          startNodeId={startNodeId}
          flowChannels={channels}
          saveEpoch={saveEpoch}
          onStatus={onStatus}
        />
      </div>

      <aside className="flow-inspector">
        <div className="flow-inspector__head">Inspector</div>

        <label className="field">
          <span>Start node</span>
          <select
            value={startNodeId}
            onChange={(e) => setStartNodeId(e.target.value)}
            className="input"
          >
            {nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.data.label || n.id} ({n.type})
              </option>
            ))}
          </select>
        </label>

        {selected ? (
          <div className="inspector-card">
            <div className="inspector-card__title">
              {selected.data.label || selected.type}
              <span className="inspector-card__mono">{selected.id}</span>
            </div>

            <label className="field">
              <span>Card title</span>
              <input
                className="input"
                value={selected.data.label}
                onChange={(e) => updateSelectedData({ label: e.target.value })}
              />
            </label>

            {(selected.type === "botText" ||
              selected.type === "botButtons" ||
              selected.type === "botTextInput") && (
              <label className="field">
                <span>{selected.type === "botText" ? "Message" : "Prompt"}</span>
                <textarea
                  className="input textarea"
                  rows={4}
                  value={(selected.data.prompt ?? selected.data.text) || ""}
                  onChange={(e) => {
                    if (selected.type === "botText") {
                      updateSelectedData({ text: e.target.value });
                    } else {
                      updateSelectedData({ prompt: e.target.value });
                    }
                  }}
                />
              </label>
            )}

            {selected.type === "botMedia" && (
              <>
                <label className="field">
                  <span>Media URL</span>
                  <input
                    className="input"
                    value={selected.data.mediaUrl ?? ""}
                    onChange={(e) => updateSelectedData({ mediaUrl: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>File name</span>
                  <input
                    className="input"
                    value={selected.data.fileName ?? ""}
                    onChange={(e) => updateSelectedData({ fileName: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Type</span>
                  <select
                    className="input"
                    value={selected.data.mediaType ?? "image"}
                    onChange={(e) =>
                      updateSelectedData({
                        mediaType: e.target.value as BotNodeData["mediaType"],
                      })
                    }
                  >
                    <option value="image">image</option>
                    <option value="video">video</option>
                    <option value="audio">audio</option>
                  </select>
                </label>
              </>
            )}

            {selected.type === "botButtons" && (
              <div className="field">
                <span>Buttons</span>
                <div className="button-list">
                  {(selected.data.buttons ?? []).map((b: BotButton, idx: number) => (
                    <div key={b.id} className="button-list__row">
                      <input
                        className="input"
                        value={b.label}
                        onChange={(e) => {
                          const next = [...(selected.data.buttons ?? [])];
                          next[idx] = { ...next[idx]!, label: e.target.value };
                          updateSelectedData({ buttons: next });
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn--ghost"
                        onClick={() => {
                          const next = (selected.data.buttons ?? []).filter((_, i) => i !== idx);
                          updateSelectedData({ buttons: next });
                          setEdges((eds) =>
                            eds
                              .filter(
                                (edge) =>
                                  !(
                                    edge.source === selected.id &&
                                    edge.sourceHandle === `btn-${idx}`
                                  ),
                              )
                              .map((edge) => {
                                if (edge.source !== selected.id) return edge;
                                const h = edge.sourceHandle;
                                if (!h?.startsWith("btn-")) return edge;
                                const j = Number(h.slice(4));
                                if (Number.isNaN(j) || j <= idx) return edge;
                                return { ...edge, sourceHandle: `btn-${j - 1}` };
                              }),
                          );
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="btn btn--secondary"
                    onClick={() =>
                      updateSelectedData({
                        buttons: [
                          ...(selected.data.buttons ?? []),
                          { id: nanoid(6), label: "New option" },
                        ],
                      })
                    }
                  >
                    Add button
                  </button>
                </div>
                <p className="field-hint">Connect each handle on the right to the next card.</p>
              </div>
            )}

            {selected.type === "botTextInput" && (
              <label className="field">
                <span>Variable name</span>
                <input
                  className="input"
                  value={selected.data.inputLabel ?? ""}
                  onChange={(e) => updateSelectedData({ inputLabel: e.target.value })}
                />
              </label>
            )}

            {selected.type === "botApi" && (
              <label className="field">
                <span>API method key</span>
                <input
                  className="input"
                  value={selected.data.apiMethod ?? ""}
                  onChange={(e) => updateSelectedData({ apiMethod: e.target.value })}
                />
              </label>
            )}

            <label className="field row">
              <input
                type="checkbox"
                checked={Boolean(selected.data.closeSession)}
                onChange={(e) => updateSelectedData({ closeSession: e.target.checked })}
              />
              <span>Close session after this step</span>
            </label>
          </div>
        ) : (
          <p className="muted">Select a card to edit its content.</p>
        )}

        <div className="inspector-actions">
          <p className="field-hint inspector-copy-hint">
            Per-channel JSON: use <strong>Preview</strong> → “Copy engine JSON for this source”.
          </p>
          <button type="button" className="btn btn--secondary" onClick={copyEngine}>
            Copy engine JSON
          </button>
          <button type="button" className="btn" onClick={saveToDisk}>
            Save flow…
          </button>
          <button type="button" className="btn btn--ghost" onClick={loadFromDisk}>
            Open flow…
          </button>
        </div>
      </aside>
    </div>
  );
}

export function FlowEditor(props: FlowEditorInnerProps) {
  return (
    <ReactFlowProvider>
      <FlowEditorInner {...props} />
    </ReactFlowProvider>
  );
}
