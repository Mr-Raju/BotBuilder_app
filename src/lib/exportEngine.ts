import type { Edge, Node } from "@xyflow/react";
import type { BotNodeData, BotNodeType } from "./botTypes";

type StepKey = string;

function stepKeyForIndex(i: number): StepKey {
  return `#${i + 1}`;
}

function normalizeKeyword(label: string): string {
  return label.trim().toLowerCase();
}

/** BFS from start; unreachable nodes appended in arbitrary stable order */
export function orderNodes(
  nodes: Node<BotNodeData, BotNodeType>[],
  edges: Edge[],
  startNodeId: string,
): string[] {
  const ids = nodes.map((n) => n.id);
  const idSet = new Set(ids);
  if (!idSet.has(startNodeId)) return [...ids];

  const adj = new Map<string, string[]>();
  for (const e of edges) {
    if (!e.source || !e.target) continue;
    const list = adj.get(e.source) ?? [];
    list.push(e.target);
    adj.set(e.source, list);
  }

  const out: string[] = [];
  const seen = new Set<string>();
  const q: string[] = [startNodeId];

  while (q.length) {
    const id = q.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    for (const t of adj.get(id) ?? []) {
      if (!seen.has(t)) q.push(t);
    }
  }

  for (const id of ids) {
    if (!seen.has(id)) out.push(id);
  }
  return out;
}

/**
 * Produces a payload close to [Bot Engine Design](https://nextiva.atlassian.net/wiki/spaces/S360/pages/2983100492/Bot+Engine+Design):
 * `source`, `steps` with `content`, `elements`, and `keywordsMap` where applicable.
 */
export function toBotEngineJson(
  nodes: Node<BotNodeData, BotNodeType>[],
  edges: Edge[],
  startNodeId: string,
  source: string,
): Record<string, unknown> {
  const order = orderNodes(nodes, edges, startNodeId);
  const idToStep = new Map<string, StepKey>();
  order.forEach((id, i) => idToStep.set(id, stepKeyForIndex(i)));

  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  const outgoing = new Map<string, Edge[]>();
  for (const e of edges) {
    const list = outgoing.get(e.source) ?? [];
    list.push(e);
    outgoing.set(e.source, list);
  }

  const steps: Record<string, unknown> = {};

  for (const id of order) {
    const n = nodeById.get(id);
    if (!n) continue;
    const stepKey = idToStep.get(id)!;
    const outs = outgoing.get(id) ?? [];

    const keywordsMap: Record<string, string> = {};
    let defaultNext: string | undefined;
    for (const e of outs) {
      const targetKey = idToStep.get(e.target);
      if (!targetKey) continue;
      const handle = e.sourceHandle ?? "out";
      if (handle.startsWith("btn-")) {
        const idx = Number(handle.slice(4));
        const buttons = n.data.buttons ?? [];
        const label = buttons[idx]?.label;
        if (label) keywordsMap[normalizeKeyword(label)] = targetKey;
      } else {
        defaultNext = targetKey;
        keywordsMap.__default = targetKey;
      }
    }

    const content = buildStepContent(n, keywordsMap, defaultNext);
    steps[stepKey] = { content };
  }

  return {
    source,
    steps,
  };
}

function buildStepContent(
  n: Node<BotNodeData, BotNodeType>,
  keywordsMap: Record<string, string>,
  defaultNext: string | undefined,
): Record<string, unknown> {
  const closeSession = Boolean(n.data.closeSession);
  const kmPublic = { ...keywordsMap };
  delete kmPublic.__default;
  const km =
    Object.keys(kmPublic).length > 0 ? { keywordsMap: { ...kmPublic } } : {};

  switch (n.type) {
    case "botApi": {
      return {
        closeSession,
        type: "apiMethod",
        apiMethod: n.data.apiMethod?.trim() || "DUMMY_BOT_API",
        elements: [],
        ...km,
      };
    }
    case "botText": {
      return {
        type: "text",
        closeSession,
        elements: [
          {
            type: "text",
            text: n.data.text?.trim() || "",
          },
        ],
        ...km,
      };
    }
    case "botMedia": {
      return {
        type: "mixed",
        closeSession,
        elements: [
          {
            type: "media",
            mediaType: n.data.mediaType ?? "image",
            mediaUrl: n.data.mediaUrl ?? "",
            fileName: n.data.fileName ?? "media",
          },
        ],
        ...km,
      };
    }
    case "botButtons": {
      const prompt = (n.data.prompt ?? n.data.text ?? "").trim();
      const buttons = n.data.buttons ?? [];
      return {
        type: "mixed",
        closeSession,
        elements: [
          ...(prompt
            ? [
                {
                  type: "text",
                  text: prompt,
                },
              ]
            : []),
          {
            type: "input",
            input: buttons.map((b) => ({
              inputType: "button",
              label: b.label,
            })),
          },
        ],
        ...km,
      };
    }
    case "botTextInput": {
      const prompt = (n.data.prompt ?? n.data.text ?? "").trim();
      const inputLabel = n.data.inputLabel?.trim() || "TS_INPUT";
      const elements: unknown[] = [];
      if (prompt) {
        elements.push({ type: "text", text: prompt });
      }
      elements.push({
        type: "userInput",
        label: inputLabel,
        nextState: defaultNext ?? null,
      });
      return {
        type: "userInput",
        closeSession,
        elements,
        ...km,
      };
    }
    default:
      return {
        type: "text",
        closeSession,
        elements: [{ type: "text", text: n.data.text ?? "" }],
        ...km,
      };
  }
}
