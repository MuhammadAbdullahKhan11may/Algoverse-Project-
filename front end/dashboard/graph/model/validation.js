/* Input rules. Every check returns { value } or { error }. */
export const MAX_VERTICES = 15;
export const MAX_LABEL = 5;
export const MAX_WEIGHT = 999;

const cleanLabel = (text) => String(text ?? '').trim();

/* Labels are compared without case, so "a" and "A" are the same vertex. */
export const sameLabel = (a, b) => cleanLabel(a).toUpperCase() === cleanLabel(b).toUpperCase();
export const findByLabel = (graph, text) => graph.vertices.find((v) => sameLabel(v.label, text));

export function checkNewLabel(graph, text) {
  const label = cleanLabel(text);
  if (!label) return { error: 'Enter a label for the vertex, e.g. A.' };
  if (!/^[A-Za-z0-9_-]+$/.test(label)) return { error: 'A label can only contain letters, digits, "-" and "_".' };
  if (label.length > MAX_LABEL) return { error: `A label can have at most ${MAX_LABEL} characters.` };
  const existing = findByLabel(graph, label);
  if (existing) return { error: `Vertex ${existing.label} already exists. Capital and small letters count as the same.` };
  if (graph.vertices.length >= MAX_VERTICES) return { error: `The graph is full: it can have at most ${MAX_VERTICES} vertices.` };
  return { value: label };
}

/* 0 is a weight like any other; a missing edge is null in the adjacency matrix. */
export function checkWeight(text) {
  const raw = String(text ?? '').trim();
  if (!raw) return { error: 'Enter a weight for the edge, e.g. 4.' };
  if (!/^[+-]?\d+$/.test(raw)) return { error: `The weight must be an integer, but "${raw}" is not.` };
  const value = Number(raw) + 0; // + 0 turns -0 into 0
  if (Math.abs(value) > MAX_WEIGHT) return { error: `The weight must be between -${MAX_WEIGHT} and ${MAX_WEIGHT}.` };
  return { value };
}
