import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { BotFlowNode } from "../../lib/botTypes";

export function BotMediaNode({ data, selected }: NodeProps<BotFlowNode>) {
  const kind = data.mediaType ?? "image";
  return (
    <div className={`bot-node bot-node--media${selected ? " bot-node--selected" : ""}`}>
      <div className="bot-node__badge">Media</div>
      <div className="bot-node__title">{data.label}</div>
      <div className="bot-node__meta">
        {kind.toUpperCase()} · {data.fileName || "file"}
      </div>
      <div className="bot-node__url">{data.mediaUrl || "https://…"}</div>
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
