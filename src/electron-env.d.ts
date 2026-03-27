export {};

declare global {
  interface Window {
    botBuilderDesktop?: {
      saveJson: (payload: {
        defaultFilename?: string;
        content: string;
      }) => Promise<{ ok: boolean; path: string | null }>;
      openJson: () => Promise<{
        ok: boolean;
        path: string | null;
        content: string | null;
      }>;
    };
  }
}
