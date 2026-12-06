export interface Node {
  id: string;
  parentId: string | null;
}

export function descendants<T extends Node>(all: T[], rootId: string): string[] {
  const out = [rootId];
  for (let i = 0; i < out.length; i++) for (const n of all) if (n.parentId === out[i] && !out.includes(n.id)) out.push(n.id);
  return out;
}

export function ancestors<T extends Node>(all: T[], id: string): T[] {
  const path: T[] = [];
  let current = all.find((n) => n.id === id);
  while (current && !path.includes(current)) {
    path.unshift(current);
    current = all.find((n) => n.id === current!.parentId);
  }
  return path;
}
