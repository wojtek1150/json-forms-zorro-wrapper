import { BuilderNode, BuilderState, ControlType, createEmptySettings, FormSettings, LayoutType } from './model';
import { createId } from './palette';
import { clone } from './tree';
import { BUNDLE_MARKER } from './generator';

export interface ImportResult {
  state: BuilderState;
  warnings: string[];
}

const omit = (value: Record<string, any>, keys: string[]): Record<string, any> => {
  const result = { ...(value || {}) };
  keys.forEach(key => delete result[key]);
  return result;
};

/** Guess builder control type from a uischema Control element and its property schema */
export const detectControlType = (element: Record<string, any>, schema: Record<string, any>): ControlType => {
  const options = element['options'] || {};
  const type = Array.isArray(schema?.['type']) ? schema['type'][0] : schema?.['type'];
  const items = schema?.['items'] && !Array.isArray(schema['items']) ? schema['items'] : null;

  if (options.detail || (type === 'array' && items && (items.type === 'object' || items.properties))) {
    return 'array';
  }
  switch (options.format) {
    case 'mention':
      return 'mention';
    case 'image':
      return 'image';
    case 'google-places':
      return 'googlePlaces';
    case 'country-iso':
      return 'countryIso';
    case 'dateRange':
      return 'dateRange';
    case 'multiselect':
      return 'multiselect';
    case 'radio':
      return 'radio';
    case 'radio-button':
      return 'radioButton';
    case 'password':
      return 'password';
  }
  if (options.wysiwyg) {
    return 'wysiwyg';
  }
  if (options.multi) {
    return 'textarea';
  }
  if (options.toggle && type === 'boolean') {
    return 'toggle';
  }
  if (options.slider) {
    return 'slider';
  }
  if (type === 'array' && items && (items.enum || items.oneOf)) {
    return 'checkboxGroup';
  }
  if (schema?.['enum'] || schema?.['oneOf']) {
    return 'select';
  }
  if (type === 'boolean') {
    return 'checkbox';
  }
  if (type === 'integer') {
    return 'integer';
  }
  if (type === 'number') {
    return 'number';
  }
  if (schema?.['format'] === 'date' || options.format === 'date') {
    return options.showTime ? 'datetime' : 'date';
  }
  if (schema?.['format'] === 'email') {
    return 'email';
  }
  return 'text';
};

const layoutTypeOf = (element: Record<string, any>): LayoutType | null => {
  switch (element['type']) {
    case 'VerticalLayout':
      return 'vertical';
    case 'HorizontalLayout':
      return 'horizontal';
    case 'Group':
      return 'group';
    case 'CardGroup':
      return 'card';
    case 'Categorization':
      return element['options']?.variant === 'stepper' ? 'stepper' : 'tabs';
    case 'Category':
      return 'category';
    default:
      return null;
  }
};

/** Parses `#/properties/a/properties/b` into ['a', 'b'] */
const scopeSegments = (scope: string): string[] =>
  (scope || '')
    .replace(/^#\/?/, '')
    .split('/')
    .filter((part, i) => !(i % 2 === 0 && part === 'properties'))
    .filter(Boolean);

interface ObjectContext {
  schema: Record<string, any>;
  used: Set<string>;
}

class Importer {
  warnings: string[] = [];

  element(element: Record<string, any>, ctx: ObjectContext): BuilderNode | null {
    if (!element || typeof element !== 'object') {
      return null;
    }
    if (element['type'] === 'Control') {
      return this.control(element, ctx);
    }
    const layoutType = layoutTypeOf(element);
    if (!layoutType) {
      this.warnings.push(`Unsupported UI schema element "${element['type']}" was skipped.`);
      return null;
    }
    const ui = omit(element, ['type', 'elements']);
    if (layoutType === 'stepper' && ui['options']) {
      ui['options'] = omit(ui['options'], ['variant']);
    }
    return {
      id: createId(),
      type: layoutType,
      ui,
      children: (element['elements'] || []).map(child => this.element(child, ctx)).filter(Boolean),
    };
  }

  control(element: Record<string, any>, ctx: ObjectContext): BuilderNode | null {
    const segments = scopeSegments(element['scope']);
    if (!segments.length) {
      this.warnings.push(`Control without a valid scope was skipped.`);
      return null;
    }
    let propertySchema = ctx.schema?.['properties']?.[segments[0]];
    let name = segments[0];
    if (segments.length > 1) {
      // nested object scope - flatten into a single property name
      let nested = propertySchema;
      for (const segment of segments.slice(1)) {
        nested = nested?.properties?.[segment];
      }
      propertySchema = nested;
      name = segments.join('_');
      this.warnings.push(`Nested scope "${element['scope']}" was flattened into property "${name}".`);
    }
    if (!propertySchema) {
      this.warnings.push(`Property "${name}" was not found in the schema - created as a string.`);
      propertySchema = { type: 'string' };
    }
    ctx.used.add(segments[0]);
    const type = detectControlType(element, propertySchema);
    const ui = omit(element, ['type', 'scope']);
    const node: BuilderNode = {
      id: createId(),
      type,
      name,
      required: segments.length === 1 && (ctx.schema?.['required'] || []).includes(name),
      schema: clone(propertySchema),
      ui,
    };
    if (type === 'array') {
      const itemSchema = propertySchema['items'] && !Array.isArray(propertySchema['items']) ? propertySchema['items'] : { type: 'object' };
      const itemCtx: ObjectContext = { schema: itemSchema, used: new Set() };
      const detail = ui['options']?.detail;
      let children: BuilderNode[] = [];
      if (detail && typeof detail === 'object' && detail.type) {
        const detailElements = detail.type === 'VerticalLayout' ? detail.elements || [] : [detail];
        children = detailElements.map(child => this.element(child, itemCtx)).filter(Boolean);
      }
      // properties without a control in the detail
      Object.keys(itemSchema['properties'] || {})
        .filter(key => !itemCtx.used.has(key))
        .forEach(key => {
          const child = this.control({ type: 'Control', scope: `#/properties/${key}`, label: itemSchema['properties'][key].title || key }, itemCtx);
          if (child) {
            children.push(child);
          }
        });
      node.children = children;
      if (ui['options']) {
        ui['options'] = omit(ui['options'], ['detail']);
        if (!Object.keys(ui['options']).length) {
          delete ui['options'];
        }
      }
      node.schema = { ...omit(node.schema, ['items']), items: omit(itemSchema, ['properties', 'required']) };
    }
    return node;
  }
}

const parseMaybeJson = (value: any): any => (typeof value === 'string' ? JSON.parse(value) : value);

/**
 * Builds the builder state from JsonForms schema + uischema (+ optional config).
 * Properties that are not used by any control are preserved in settings.extraProperties.
 */
export const importForm = (schemaInput: any, uischemaInput: any, configInput?: any): ImportResult => {
  const schema = clone(parseMaybeJson(schemaInput) || { type: 'object', properties: {} });
  const uischema = clone(parseMaybeJson(uischemaInput));
  const config = clone(parseMaybeJson(configInput) || {});
  const importer = new Importer();
  const ctx: ObjectContext = { schema, used: new Set() };
  const settings: FormSettings = createEmptySettings();
  settings.config = { ...config };

  let nodes: BuilderNode[] = [];
  if (!uischema) {
    // generate default UI - one control per property
    nodes = Object.keys(schema.properties || {})
      .map(key => importer.control({ type: 'Control', scope: `#/properties/${key}`, label: schema.properties[key].title || key }, ctx))
      .filter(Boolean);
  } else if (uischema.type === 'VerticalLayout') {
    settings.label = uischema.label;
    settings.description = uischema.description;
    settings.rootOptions = { ...(uischema.options || {}) };
    if (uischema.rule) {
      importer.warnings.push('Rule of the root layout is not supported and was skipped.');
    }
    nodes = (uischema.elements || []).map(el => importer.element(el, ctx)).filter(Boolean);
  } else {
    const node = importer.element(uischema, ctx);
    nodes = node ? [node] : [];
  }

  const extraProperties: Record<string, any> = {};
  Object.keys(schema.properties || {}).forEach(key => {
    if (!ctx.used.has(key)) {
      extraProperties[key] = schema.properties[key];
    }
  });
  settings.extraProperties = extraProperties;
  settings.extraRequired = (schema.required || []).filter(key => extraProperties[key]);
  settings.schemaExtras = omit(schema, ['type', 'properties', 'required']);

  return { state: { nodes, settings }, warnings: importer.warnings };
};

/** Accepts builder bundle ({schema, uischema, config}) */
export const importBundle = (input: any): ImportResult => {
  const bundle = parseMaybeJson(input);
  if (!bundle || typeof bundle !== 'object') {
    throw new Error('Invalid file - JSON object expected');
  }
  if (bundle.schema || bundle.uischema) {
    return importForm(bundle.schema, bundle.uischema, bundle.config);
  }
  if (bundle.type === 'object' && bundle.properties) {
    return importForm(bundle, null);
  }
  throw new Error(`Unrecognized file. Expected an object with "schema" and "uischema" keys (${BUNDLE_MARKER}).`);
};
