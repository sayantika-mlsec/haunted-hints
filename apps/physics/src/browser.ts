export function readStartHash(): string {
  return window.location.hash;
}

export function applyDocumentTitle(title: string): void {
  document.title = title;
}

export function getRootElement(): HTMLElement {
  const root = document.getElementById("root");
  if (root === null) throw new Error('Root element "#root" not found');
  return root;
}
// Scrolls the element with this id into view by the smallest move. It does not move focus.
// jsdom has no scrollIntoView, so a missing method is skipped.
export function scrollIdIntoView(id: string): void {
  const el = document.getElementById(id);
  if (el !== null && typeof el.scrollIntoView === "function") {
    el.scrollIntoView({ block: "nearest" });
  }
}
