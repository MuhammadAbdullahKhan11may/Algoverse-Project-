export const MAX_SIZE = 20;
export const MIN_VALUE = -999;
export const MAX_VALUE = 999;

const INTEGER = /^[+-]?\d+$/;

/* Validates a list of raw text entries. Returns { values, errors }. */
export function validateEntries(entries) {
  const errors = [];
  const values = [];

  if (entries.length === 0) {
    return { values, errors: ['The array is empty. Add at least one element before generating.'] };
  }
  if (entries.length > MAX_SIZE) {
    errors.push(`The array has ${entries.length} elements. The maximum size is ${MAX_SIZE}.`);
  }

  entries.forEach((raw, i) => {
    const text = String(raw).trim();
    const where = `Element ${i + 1} (index ${i})`;
    if (text === '') {
      errors.push(`${where} is empty. Enter a whole number or remove it.`);
    } else if (!INTEGER.test(text)) {
      errors.push(`${where} is "${text}", which is not an integer. Use whole numbers like 12 or -5.`);
    } else {
      const value = Number(text);
      if (value < MIN_VALUE || value > MAX_VALUE) {
        errors.push(`${where} is ${value}. Keep values between ${MIN_VALUE} and ${MAX_VALUE} so they stay readable.`);
      } else {
        values.push(value);
      }
    }
  });

  return { values: errors.length ? [] : values, errors };
}

/* Splits comma-separated text into raw entries (keeps empty ones so they can be reported). */
export function splitDirectInput(text) {
  if (text.trim() === '') return [];
  return text.split(',');
}

/* 5 to 10 values between 1 and 99. */
export function randomArray(min = 5, max = 10) {
  const size = min + Math.floor(Math.random() * (max - min + 1));
  return Array.from({ length: size }, () => 1 + Math.floor(Math.random() * 99));
}
