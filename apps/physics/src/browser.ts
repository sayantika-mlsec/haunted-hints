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
