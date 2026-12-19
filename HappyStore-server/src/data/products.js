export const products = [];

let nextId = 1;

export function generateId() {
  return nextId++;
}
