import type { Edge, Node } from "@xyflow/react";

export type BotNodeType =
  | "botText"
  | "botMedia"
  | "botButtons"
  | "botTextInput"
  | "botApi";

export type BotButton = { id: string; label: string };

export type BotNodeData = {
  label: string;
  /** Message body for text / buttons prompt */
  text?: string;
  /** Alias for prompt line on button cards */
  prompt?: string;
  mediaUrl?: string;
  mediaType?: "image" | "video" | "audio";
  fileName?: string;
  buttons?: BotButton[];
  /** Stored user input variable name (Bot Engine style) */
  inputLabel?: string;
  apiMethod?: string;
  closeSession?: boolean;
};

export type BotFlowNode = Node<BotNodeData, BotNodeType>;
export type BotFlowEdge = Edge;

export type MessengerChannel =
  | "LiveChat"
  | "Whatsapp"
  | "Facebook"
  | "X"
  | "WebWidget";

export const DEFAULT_CHANNELS: MessengerChannel[] = [
  "LiveChat",
  "Whatsapp",
  "Facebook",
  "X",
];

export type PersistedFlow = {
  version: 1;
  name: string;
  source: MessengerChannel;
  channels: MessengerChannel[];
  startNodeId: string;
  nodes: BotFlowNode[];
  edges: BotFlowEdge[];
};
