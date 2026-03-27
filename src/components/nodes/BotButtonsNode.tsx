import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { BotFlowNode } from "../../lib/botTypes";

export function BotButtonsNode({ data, selected }: NodeProps<BotFlowNode>) {
  const buttons = data.buttons?.length
    ? data.buttons
    : [
        { id: "a", label: "Option A" },
        { id: "b", label: "Option B" },
      ];
  const prompt = data.prompt ?? data.text ?? "";

  return (
    <div className={`bot-node bot-node--wide${selected ? " bot-node--selected" : ""}`}>
      <div className="bot-node__badge">Buttons</div>
      <div className="bot-node__title">{data.label}</div>
      {prompt ? <p className="bot-node__body">{prompt}</p> : null}
      <div className="bot-node__buttons">
        {buttons.map((b, i) => (
          <div key={b.id} className="bot-node__button-row">
            <span className="bot-node__button-label">{b.label}</span>
            <Handle
              className="bot-handle bot-handle--source bot-handle--inline"
              type="source"
              position={Position.Right}
              id={`btn-${i}`}
            />
          </div>
        ))}
      </div>
      <Handle className="bot-handle bot-handle--target" type="target" position={Position.Top} />
    </div>
  );
}
