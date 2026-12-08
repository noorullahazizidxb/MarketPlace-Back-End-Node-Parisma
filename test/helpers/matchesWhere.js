// Minimal evaluator for the Prisma where-clause subset used by cleanup and seed queries
// (AND, OR, equality, null, lt, lte, gt, gte, not, in, notIn, startsWith and to-one relation
// filters), so tests can assert which rows a query matches.

const OPERATORS = {
  lt: (value, operand) => value != null && value < operand,
  lte: (value, operand) => value != null && value <= operand,
  gt: (value, operand) => value != null && value > operand,
  gte: (value, operand) => value != null && value >= operand,
  not: (value, operand) => !matchesValue(value, operand),
  in: (value, operand) => operand.includes(value),
  notIn: (value, operand) => !operand.includes(value),
  startsWith: (value, operand) => typeof value === 'string' && value.startsWith(operand),
};

function sameValue(value, operand) {
  if (value instanceof Date && operand instanceof Date) return value.getTime() === operand.getTime();
  return value === operand;
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !(value instanceof Date) && !Array.isArray(value);
}

function matchesValue(value, condition) {
  if (!isPlainObject(condition)) return sameValue(value ?? null, condition);
  if (isPlainObject(value)) return matchesWhere(value, condition);
  return Object.entries(condition).every(([operator, operand]) => {
    const evaluate = OPERATORS[operator];
    if (!evaluate) throw new Error(`Unsupported operator in test evaluator: ${operator}`);
    return evaluate(value ?? null, operand);
  });
}

export function matchesWhere(row, where) {
  return Object.entries(where).every(([key, condition]) => {
    if (key === 'AND') return condition.every((part) => matchesWhere(row, part));
    if (key === 'OR') return condition.some((part) => matchesWhere(row, part));
    return matchesValue(row[key], condition);
  });
}
