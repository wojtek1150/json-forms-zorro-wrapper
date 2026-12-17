export type RuleOperator =
  | 'eq'
  | 'neq'
  | 'in'
  | 'notIn'
  | 'true'
  | 'false'
  | 'filled'
  | 'empty'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'contains'
  | 'pattern';

export interface SimpleCondition {
  scope: string;
  op: RuleOperator;
  value?: any;
}

export interface SimpleRule {
  effect: 'SHOW' | 'HIDE' | 'ENABLE' | 'DISABLE';
  combinator: 'AND' | 'OR';
  conditions: SimpleCondition[];
  required: boolean;
}

export const RULE_EFFECTS = [
  { value: 'SHOW', label: 'Show when' },
  { value: 'HIDE', label: 'Hide when' },
  { value: 'ENABLE', label: 'Enable when' },
  { value: 'DISABLE', label: 'Disable when' },
];

export const RULE_OPERATORS: { value: RuleOperator; label: string; needsValue: 'none' | 'single' | 'list' | 'number' | 'text' }[] = [
  { value: 'eq', label: 'equals', needsValue: 'single' },
  { value: 'neq', label: 'not equals', needsValue: 'single' },
  { value: 'in', label: 'is one of', needsValue: 'list' },
  { value: 'notIn', label: 'is none of', needsValue: 'list' },
  { value: 'true', label: 'is true / checked', needsValue: 'none' },
  { value: 'false', label: 'is false / unchecked', needsValue: 'none' },
  { value: 'filled', label: 'is filled', needsValue: 'none' },
  { value: 'empty', label: 'is empty', needsValue: 'none' },
  { value: 'gt', label: '>', needsValue: 'number' },
  { value: 'gte', label: '≥', needsValue: 'number' },
  { value: 'lt', label: '<', needsValue: 'number' },
  { value: 'lte', label: '≤', needsValue: 'number' },
  { value: 'contains', label: 'contains (list)', needsValue: 'single' },
  { value: 'pattern', label: 'matches regex', needsValue: 'text' },
];

const FILLED_SCHEMA = {
  anyOf: [{ type: 'string', minLength: 1 }, { type: 'number' }, { type: 'boolean' }, { type: 'array', minItems: 1 }, { type: 'object' }],
};

const same = (a: any, b: any): boolean => JSON.stringify(a) === JSON.stringify(b);

export const conditionToSchema = (condition: SimpleCondition): Record<string, any> => {
  const { scope, op, value } = condition;
  let schema: Record<string, any>;
  switch (op) {
    case 'eq':
      schema = { const: value };
      break;
    case 'neq':
      schema = { not: { const: value } };
      break;
    case 'in':
      schema = { enum: Array.isArray(value) ? value : [value] };
      break;
    case 'notIn':
      schema = { not: { enum: Array.isArray(value) ? value : [value] } };
      break;
    case 'true':
      schema = { const: true };
      break;
    case 'false':
      schema = { not: { const: true } };
      break;
    case 'filled':
      schema = FILLED_SCHEMA;
      break;
    case 'empty':
      schema = { not: FILLED_SCHEMA };
      break;
    case 'gt':
      schema = { type: 'number', exclusiveMinimum: Number(value) };
      break;
    case 'gte':
      schema = { type: 'number', minimum: Number(value) };
      break;
    case 'lt':
      schema = { type: 'number', exclusiveMaximum: Number(value) };
      break;
    case 'lte':
      schema = { type: 'number', maximum: Number(value) };
      break;
    case 'contains':
      schema = { type: 'array', contains: { const: value } };
      break;
    case 'pattern':
      schema = { type: 'string', pattern: String(value ?? '') };
      break;
  }
  return { scope, schema: JSON.parse(JSON.stringify(schema)) };
};

export const schemaToCondition = (condition: Record<string, any>): SimpleCondition | null => {
  if (!condition || typeof condition !== 'object' || typeof condition['scope'] !== 'string') {
    return null;
  }
  const scope = condition['scope'];
  if (condition['type'] === 'LEAF') {
    return { scope, op: condition['expectedValue'] === true ? 'true' : 'eq', value: condition['expectedValue'] };
  }
  const schema = condition['schema'];
  if (!schema || typeof schema !== 'object') {
    return null;
  }
  const keys = Object.keys(schema).sort().join(',');
  if (same(schema, FILLED_SCHEMA)) {
    return { scope, op: 'filled' };
  }
  if (keys === 'not' && same(schema.not, FILLED_SCHEMA)) {
    return { scope, op: 'empty' };
  }
  if (keys === 'const') {
    return schema.const === true ? { scope, op: 'true' } : { scope, op: 'eq', value: schema.const };
  }
  if (keys === 'enum') {
    return { scope, op: 'in', value: schema.enum };
  }
  if (keys === 'not') {
    const notKeys = Object.keys(schema.not || {}).join(',');
    if (notKeys === 'const') {
      return schema.not.const === true ? { scope, op: 'false' } : { scope, op: 'neq', value: schema.not.const };
    }
    if (notKeys === 'enum') {
      return { scope, op: 'notIn', value: schema.not.enum };
    }
    return null;
  }
  const numeric: Record<string, RuleOperator> = { exclusiveMinimum: 'gt', minimum: 'gte', exclusiveMaximum: 'lt', maximum: 'lte' };
  for (const key of Object.keys(numeric)) {
    if (keys === [key, 'type'].sort().join(',') && schema.type === 'number') {
      return { scope, op: numeric[key], value: schema[key] };
    }
  }
  if (keys === 'contains,type' && schema.type === 'array' && Object.keys(schema.contains || {}).join(',') === 'const') {
    return { scope, op: 'contains', value: schema.contains.const };
  }
  if (keys === 'pattern,type' && schema.type === 'string') {
    return { scope, op: 'pattern', value: schema.pattern };
  }
  return null;
};

/** Converts a JsonForms rule into the simple editor model, or null when the rule is too complex */
export const ruleToSimple = (rule: Record<string, any>): SimpleRule | null => {
  if (!rule || !rule['condition']) {
    return null;
  }
  const condition = rule['condition'];
  let combinator: 'AND' | 'OR' = 'AND';
  let list: Record<string, any>[];
  if (condition['type'] === 'AND' || condition['type'] === 'OR') {
    combinator = condition['type'];
    list = condition['conditions'] || [];
  } else {
    list = [condition];
  }
  const conditions = list.map(schemaToCondition);
  if (conditions.some(c => !c)) {
    return null;
  }
  return { effect: rule['effect'] || 'SHOW', combinator, conditions, required: !!rule['required'] };
};

export const simpleToRule = (simple: SimpleRule): Record<string, any> => {
  const conditions = simple.conditions.filter(c => !!c.scope).map(conditionToSchema);
  const condition = conditions.length === 1 ? conditions[0] : { type: simple.combinator, conditions };
  const rule: Record<string, any> = { effect: simple.effect, condition };
  if (simple.required) {
    rule['required'] = true;
  }
  return rule;
};
