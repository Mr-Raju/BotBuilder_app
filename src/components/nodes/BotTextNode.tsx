import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { BotFlowNode } from "../../lib/botTypes";

export function BotTextNode({ data, selected }: NodeProps<BotFlowNode>) {
  return (
    <div className={`bot-node${selected ? " bot-node--selected" : ""}`}>
      <div className="bot-node__badge">Text</div>
      <div className="bot-node__title">{data.label}</div>
      <p className="bot-node__body">{data.text || "Message…"}</p>
      <Handle className="bot-handle bot-handle--target" type="target" position={Position.Top} />
      <Handle
        className="bot-handle bot-handle--source"
        type="source"
        position={Position.Bottom}
        id="out"
      />
    </div>
  );
}
