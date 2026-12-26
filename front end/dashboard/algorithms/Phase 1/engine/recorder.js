/*
 * Collects the execution states of one run. Every state is plain data in the format of the shared
 * playback and Learning Panel (phase, step, title, summary, explanation, facts), plus what the
 * workspace draws:
 *   nodes, edges   { id: role }      roles are explained in learning/content.js
 *   badges         { id: text }      short text below a vertex
 *   data           [table | list | matrix]   the algorithm's own data structures
 *   transposed     true while the algorithm works on the graph with reversed edges
 */
export function recorder() {
  const states = [];
  const add = (phase) => (state) => { states.push({ phase, step: states.length, nodes: {}, edges: {}, badges: {}, data: [], facts: [], ...state }); };
  return {
    ready: add('ready'),
    step: add('step'),
    complete: add('complete'),
    finish(result) {
      const stats = { totalSteps: states.length - 1 };
      return { states: states.map((s) => ({ ...s, stats })), result };
    },
  };
}
