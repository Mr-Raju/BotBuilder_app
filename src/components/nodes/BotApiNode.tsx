import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { BotFlowNode } from "../../lib/botTypes";

export function BotApiNode({ data, selected }: NodeProps<BotFlowNode>) {
  return (
    <div className={`bot-node bot-node--api${selected ? " bot-node--selected" : ""}`}>
      <div className="bot-node__badge">API</div>
      <div className="bot-node__title">{data.label}</div>
      <code className="bot-node__code">{data.apiMethod || "METHOD_NAME"}</code>
      <p className="bot-node__hint">Map branch labels to next steps via edges from this node.</p>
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
