import type { Edge, Node } from "@xyflow/react";
import type { BotNodeData, BotNodeType } from "./botTypes";

export function getDefaultTarget(edges: Edge[], sourceId: string): string | undefined {
  const match = edges.find(
    (e) => e.source === sourceId && (!e.sourceHandle || e.sourceHandle === "out"),
  );
  return match?.target;
}

export function getButtonTarget(
  edges: Edge[],
  sourceId: string,
  buttonIndex: number,
): string | undefined {
  const match = edges.find(
    (e) => e.source === sourceId && e.sourceHandle === `btn-${buttonIndex}`,
  );
  return match?.target;
}

export function interpolateVars(text: string, vars: Record<string, string>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? `{{${key}}}`);
}

export function getNodeById(
  nodes: Node<BotNodeData, BotNodeType>[],
  id: string,
): Node<BotNodeData, BotNodeType> | undefined {
  return nodes.find((n) => n.id === id);
}
