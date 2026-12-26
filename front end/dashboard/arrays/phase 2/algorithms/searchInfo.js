/* Descriptions and complexity facts for each search algorithm. */

export const SEARCH_ALGORITHMS = {
  linear: {
    id: 'linear',
    label: 'Linear Search',
    tagline: 'Check elements one by one',
    requirement: 'any array',
    description:
      'Linear search starts at index 0 and compares each element with the target, moving one position to the right each time. It stops as soon as it finds a match, or when it runs out of elements. The array does not need to be sorted.',
    complexity: [
      { name: 'Best Case', value: 'O(1)', note: 'The target is at the first index: one comparison.' },
      { name: 'Average Case', value: 'O(n)', note: 'Several elements (about n / 2) are examined before the target is found.' },
      { name: 'Worst Case', value: 'O(n)', note: 'The target is at the last index or does not exist: all n elements are compared.' },
      { name: 'Space Complexity', value: 'O(1)', note: 'Only the index i is stored (iterative implementation).' },
    ],
  },
  binary: {
    id: 'binary',
    label: 'Binary Search',
    tagline: 'Halve a sorted range',
    requirement: 'sorted array only',
    description:
      'Binary search works on a sorted array. It looks at the middle element of the current search range: if it is the target, the search ends; if it is smaller, the left half (and the middle) is discarded; if it is larger, the right half is discarded. Each comparison halves the range.',
    complexity: [
      { name: 'Best Case', value: 'O(1)', note: 'The target is at the middle position: found by the first comparison.' },
      { name: 'Average Case', value: 'O(log n)', note: 'The search range is repeatedly divided in half.' },
      { name: 'Worst Case', value: 'O(log n)', note: 'The range is halved until it is exhausted, or the target is found at the deepest level.' },
      { name: 'Space Complexity', value: 'O(1)', note: 'Only low, high and mid are stored (iterative implementation; a recursive version uses O(log n) stack space).' },
    ],
  },
};

export const SEARCH_NOTATIONS = [
  {
    symbol: 'O',
    name: 'Big O – upper asymptotic bound',
    text: 'At most this much growth, for large n. Linear search is O(n): it never needs more than a constant times n comparisons. Binary search is O(log n).',
  },
  {
    symbol: 'Ω',
    name: 'Big Omega – lower asymptotic bound',
    text: 'At least this much growth. In the worst case, linear search is Ω(n): when the target is missing it cannot skip any element.',
  },
  {
    symbol: 'Θ',
    name: 'Big Theta – tight asymptotic bound',
    text: 'Used when the upper and lower bounds match. Linear search\'s worst case is Θ(n), and binary search\'s worst case is Θ(log n).',
  },
];

/* Largest number of comparisons binary search can need for n elements: floor(log2 n) + 1. */
export const maxBinaryComparisons = (n) => (n > 0 ? Math.floor(Math.log2(n)) + 1 : 0);
