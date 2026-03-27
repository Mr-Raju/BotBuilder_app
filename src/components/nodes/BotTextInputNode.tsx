import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { BotFlowNode } from "../../lib/botTypes";

export function BotTextInputNode({ data, selected }: NodeProps<BotFlowNode>) {
  const prompt = data.prompt ?? data.text ?? "";
  const variable = data.inputLabel || "TS_INPUT";

  return (
    <div className={`bot-node${selected ? " bot-node--selected" : ""}`}>
      <div className="bot-node__badge">Text input</div>
      <div className="bot-node__title">{data.label}</div>
      {prompt ? <p className="bot-node__body">{prompt}</p> : null}
      <div className="bot-node__meta">Stores → {`{{${variable}}}`}</div>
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
