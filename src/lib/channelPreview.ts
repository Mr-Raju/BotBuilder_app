import type { BotButton, MessengerChannel } from "./botTypes";

/** Soft limits for preview UX only — not enforced in export. */
export function maxQuickReplyButtons(c: MessengerChannel): number {
  switch (c) {
    case "Whatsapp":
      return 3;
    case "Facebook":
      return 13;
    case "X":
      return 0;
    default:
      return 99;
  }
}

export function splitButtonsForPreview(
  buttons: BotButton[],
  c: MessengerChannel,
): { primary: BotButton[]; overflow: BotButton[] } {
  const max = maxQuickReplyButtons(c);
  if (max <= 0) {
    return { primary: [], overflow: buttons };
  }
  return {
    primary: buttons.slice(0, max),
    overflow: buttons.slice(max),
  };
}

export function channelPreviewBanner(c: MessengerChannel): string | null {
  switch (c) {
    case "Whatsapp":
      return "WhatsApp-style preview: first few options as quick replies; confirm limits in Meta’s API.";
    case "Facebook":
      return "Messenger-style preview: many buttons supported; layout may differ in production.";
    case "X":
      return "X / Twitter DMs: often text-first; list choices as numbered options in preview.";
    case "WebWidget":
      return "Web widget: closest to LiveChat-style rich UI.";
    default:
      return null;
  }
}
