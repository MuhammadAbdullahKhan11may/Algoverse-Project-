/*
 * The array-based stack itself: a fixed-size array and the index of the top element.
 * The execution states run on this class, and stackProgram.js prints the same class as
 * C++ and Python. Outside code can only reach the top: peek, push and pop.
 *
 *   empty: top = -1     first push: top = 0     full: top = capacity - 1
 */
export class ArrayStack {
  constructor(capacity) {
    this.capacity = capacity;
    this.arr = new Array(capacity).fill(null);
    this.top = -1;
  }

  isEmpty() { return this.top === -1; }

  isFull() { return this.top === this.capacity - 1; }

  size() { return this.top + 1; }

  peek() {
    if (this.isEmpty()) throw new Error('Stack Underflow');
    return this.arr[this.top];
  }

  push(element) {
    if (this.isFull()) throw new Error('Stack Overflow');
    this.top += 1;
    this.arr[this.top] = element;
  }

  pop() {
    if (this.isEmpty()) throw new Error('Stack Underflow');
    const element = this.arr[this.top];
    this.top -= 1;
    return element;
  }

  /* What the stack holds now: slots 0..top. Slots above top are not part of the stack. */
  snapshot() {
    return { top: this.top, items: this.arr.slice(0, this.top + 1).map((el) => (el ? { ...el } : null)) };
  }
}
