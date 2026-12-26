/*
 * The shared traversal, search and sorts speak of a queue with enqueue and dequeue. For a deque
 * those are insertRear and deleteFront. Whole sentences that only hold for a queue come first.
 */
const SENTENCES = [
  ['The element that arrived first is read first, which is the FIFO order.', 'The index moves with i = (i + 1) % capacity, so it continues at index 0 after the last slot, and exactly size elements are read.'],
  ['would have to dequeue the elements to see them.', 'would have to delete elements to see the ones between the two ends.'],
  ['With only enqueue and dequeue, all elements would have to leave and enter again, which is O(n) in every case.', 'Through the two ends alone, every element in front of the target would have to leave and enter again.'],
  ['Sort a queue using only queue operations, with auxiliary queues as working space.', 'Sort the deque through its ends, with auxiliary deques as working space. Sorting changes the order, and so which element each end gives next.'],
  ['Dequeue neighbours, compare them', 'Take neighbours out at FRONT, compare them'],
  ['because elements behind FRONT can only be reached by dequeuing those before them', 'because the elements between the two ends can only be reached by deleting those before them'],
  ['because a queue can only be extended there', 'because this sort only inserts there'],
  ['A queue only accepts elements at REAR, so ordered must be rebuilt.', 'This sort only inserts at REAR, so ordered is rebuilt around it.'],
  ['The original queue holds all its elements again, in order.', 'The original deque holds all its elements again, in the new order. The next operation at FRONT or REAR meets that order.'],
  ['is simply enqueued; otherwise', 'is simply inserted there; otherwise'],
  ['and is enqueued:', 'and is inserted there:'],
  ['One enqueue is enough', 'One insertion is enough'],
  ['2n dequeues and 2n enqueues', '2n deletions at FRONT and 2n insertions at REAR'],
  ['Dequeues + enqueues', 'Deletions + insertions'],
  ['dequeued neighbours', 'neighbours from FRONT'],
];
const WORDS = [
  [/\benqueue\(/g, 'insertRear('], [/\bdequeue\(/g, 'deleteFront('], [/\bpeek\(/g, 'peekFront('],
  [/(\d) enqueue/g, '$1 insertion'], [/(\d) dequeue/g, '$1 deletion'], [/\benqueue\b/g, 'insert'],
  [/\bEnqueues\b/g, 'Insertions'], [/\bDequeues\b/g, 'Deletions'],
  [/\bqueue(s?)\b/g, 'deque$1'], [/\bQueue\b/g, 'Deque'],
];
export const say = (text) => WORDS.reduce((t, [from, to]) => t.replace(from, to), SENTENCES.reduce((t, [from, to]) => t.replace(from, to), text));

const CODE = {
  cpp: { enqueue: 'insertRear', dequeue: 'deleteFront', peek: 'peekFront' },
  python: { enqueue: 'insert_rear', dequeue: 'delete_front', peek: 'peek_front' },
};
export const sayCode = (lang, line) => line.replace(/\.(enqueue|dequeue|peek)\(/g, (_, name) => `.${CODE[lang][name]}(`).replace(/\bqueue\b/g, 'deque')
  // The longer names leave less room: shorter comments, and a statement that does not fit continues on a second line.
  .replace('came first', 'earlier').replace('goes ahead: a swap', 'ahead: a swap')
  .replace(/^( +)(\w+\.insert_?[rR]ear\()(\w+\.delete_?[fF]ront\(\).*)$/, (all, indent, call, rest) => (all.length > 42 ? `${indent}${call}\n${indent}  ${rest}` : all))
  .replace(/^ {2}( +\w+\.delete_?[fF]ront\(\)\);?)$/, (all, rest) => (all.length > 42 ? rest : all));
