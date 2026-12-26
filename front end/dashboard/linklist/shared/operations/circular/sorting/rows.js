/*
 * The canvas rows of a sort that moves nodes from an unsorted ring to a sorted one. Once
 * `head = sortedHead` has run, both names mean the same ring: it is drawn once, as sorted.
 */
export const twoRings = (run) => {
  const { head, sortedHead } = run.v;
  const sorted = { label: 'sorted', starts: [sortedHead?.id ?? null] };
  return head && head === sortedHead ? [sorted] : [{ label: 'unsorted', starts: [head?.id ?? null] }, sorted];
};
