/**
 * Save / open flow JSON: Electron IPC when packaged with preload,
 * otherwise browser (File System Access API, download, or file input).
 */

export type SaveResult = { ok: boolean; path: string | null };
export type OpenResult = { ok: boolean; path: string | null; content: string | null };

function defaultFilename(flowName: string): string {
  const base = flowName.replace(/\s+/g, "-").toLowerCase() || "bot-flow";
  return `${base}.json`;
}

export async function saveFlowJson(flowName: string, content: string): Promise<SaveResult> {
  const suggested = defaultFilename(flowName);
  const desktop = window.botBuilderDesktop;

  if (desktop) {
    return desktop.saveJson({ defaultFilename: suggested, content });
  }

  if (typeof window.showSaveFilePicker === "function") {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: suggested,
        types: [
          {
            description: "JSON",
            accept: { "application/json": [".json"] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      return { ok: true, path: handle.name };
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        return { ok: false, path: null };
      }
      throw e;
    }
  }

  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = suggested;
  a.rel = "noopener";
  a.click();
  URL.revokeObjectURL(url);
  return { ok: true, path: suggested + " (download)" };
}

function openWithFileInput(): Promise<OpenResult> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    let settled = false;
    const finish = (r: OpenResult) => {
      if (settled) return;
      settled = true;
      resolve(r);
    };

    input.addEventListener("change", () => {
      const file = input.files?.[0];
      if (!file) {
        finish({ ok: false, path: null, content: null });
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        finish({
          ok: true,
          path: file.name,
          content: typeof reader.result === "string" ? reader.result : null,
        });
      };
      reader.onerror = () => finish({ ok: false, path: null, content: null });
      reader.readAsText(file);
    });

    input.addEventListener("cancel", () => {
      finish({ ok: false, path: null, content: null });
    });

    input.click();
  });
}

export async function openFlowJson(): Promise<OpenResult> {
  const desktop = window.botBuilderDesktop;
  if (desktop) {
    return desktop.openJson();
  }

  if (typeof window.showOpenFilePicker === "function") {
    try {
      const handles = await window.showOpenFilePicker({
        multiple: false,
        types: [
          {
            description: "JSON",
            accept: { "application/json": [".json"] },
          },
        ],
      });
      const handle = handles[0];
      if (!handle) return { ok: false, path: null, content: null };
      const file = await handle.getFile();
      const content = await file.text();
      return { ok: true, path: file.name, content };
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        return { ok: false, path: null, content: null };
      }
      throw e;
    }
  }

  return openWithFileInput();
}
