import { BuilderNode, BuilderState, isControlType, LayoutType } from './model';
import { clone, walk } from './tree';

const LAYOUT_UI_TYPE: Record<LayoutType, string> = {
  vertical: 'VerticalLayout',
  horizontal: 'HorizontalLayout',
  group: 'Group',
  card: 'CardGroup',
  tabs: 'Categorization',
  stepper: 'Categorization',
  category: 'Category',
};

const isEmptyValue = (value: any): boolean =>
  value === undefined || value === null || (typeof value === 'string' && value === '') || (Array.isArray(value) && value.length === 0);

/** Removes undefined / empty values (but keeps `label: ''` which hides the label of a control) */
export const compact = (value: Record<string, any>, keepEmptyLabel = false): Record<string, any> => {
  const result: Record<string, any> = {};
  Object.keys(value || {}).forEach(key => {
    const item = value[key];
    if (key === 'label' && keepEmptyLabel && item === '') {
      result[key] = '';
      return;
    }
    if (isEmptyValue(item)) {
      return;
    }
    if (item && typeof item === 'object' && !Array.isArray(item) && key === 'options') {
      const options = compactOptions(item);
      if (Object.keys(options).length) {
        result[key] = options;
      }
      return;
    }
    result[key] = item;
  });
  return result;
};

const compactOptions = (options: Record<string, any>): Record<string, any> => {
  const result: Record<string, any> = {};
  Object.keys(options).forEach(key => {
    const item = options[key];
    if (item === undefined || item === null || item === '') {
      return;
    }
    result[key] = item;
  });
  return result;
};

// ==================== JSON SCHEMA ====================

export const collectProperties = (nodes: BuilderNode[]): { properties: Record<string, any>; required: string[] } => {
  const properties: Record<string, any> = {};
  const required: string[] = [];
  const visit = (items: BuilderNode[]) =>
    items.forEach(node => {
      if (isControlType(node.type)) {
        if (!node.name) {
          return;
        }
        properties[node.name] = propertySchema(node);
        if (node.required && !required.includes(node.name)) {
          required.push(node.name);
        }
      } else if (node.children) {
        visit(node.children);
      }
    });
  visit(nodes);
  return { properties, required };
};

export const propertySchema = (node: BuilderNode): Record<string, any> => {
  const schema = clone(node.schema || { type: 'string' });
  if (node.type === 'array') {
    const { properties, required } = collectProperties(node.children || []);
    const items = schema.items && typeof schema.items === 'object' && !Array.isArray(schema.items) ? schema.items : {};
    schema.type = 'array';
    schema.items = { ...items, type: 'object', properties };
    if (required.length) {
      schema.items.required = required;
    } else {
      delete schema.items.required;
    }
  }
  return schema;
};

export const buildSchema = (state: BuilderState): Record<string, any> => {
  const { properties, required } = collectProperties(state.nodes);
  const extras = clone(state.settings.schemaExtras || {});
  const extraProperties = clone(state.settings.extraProperties || {});
  Object.keys(properties).forEach(key => delete extraProperties[key]);
  const allProperties = { ...properties, ...extraProperties };
  const allRequired = [...required, ...(state.settings.extraRequired || []).filter(name => extraProperties[name] && !required.includes(name))];
  const schema: Record<string, any> = { ...extras, type: 'object', properties: allProperties };
  if (allRequired.length) {
    schema['required'] = allRequired;
  }
  return schema;
};

// ==================== UI SCHEMA ====================

export const uiElement = (node: BuilderNode): Record<string, any> => {
  if (isControlType(node.type)) {
    const element: Record<string, any> = { type: 'Control', scope: `#/properties/${node.name}`, ...compact(node.ui, true) };
    if (node.type === 'array' && node.children?.length) {
      element['options'] = {
        ...(element['options'] || {}),
        detail: { type: 'VerticalLayout', elements: node.children.map(uiElement) },
      };
    }
    return element;
  }
  const layoutType = node.type as LayoutType;
  const element: Record<string, any> = { type: LAYOUT_UI_TYPE[layoutType], ...compact(node.ui) };
  if (layoutType === 'stepper') {
    element['options'] = { ...(element['options'] || {}), variant: 'stepper' };
  }
  if (layoutType === 'tabs' && element['options']?.variant) {
    delete element['options'].variant;
  }
  if (layoutType === 'category' && !element['label']) {
    element['label'] = 'Untitled';
  }
  element['elements'] = (node.children || []).map(uiElement);
  return element;
};

export const buildUiSchema = (state: BuilderState): Record<string, any> => {
  const { settings } = state;
  const root: Record<string, any> = { type: 'VerticalLayout' };
  if (settings.label) {
    root['label'] = settings.label;
  }
  if (settings.description) {
    root['description'] = settings.description;
  }
  const options = compact({ options: settings.rootOptions || {} })['options'];
  if (options) {
    root['options'] = options;
  }
  root['elements'] = state.nodes.map(uiElement);
  return root;
};

// ==================== CONFIG ====================

/** Keys of functions referenced from ui schema (config.disabledDateFn / config.disabledTimeFn) */
export const referencedFunctionKeys = (nodes: BuilderNode[]): { disabledDateFn: string[]; disabledTimeFn: string[] } => {
  const disabledDateFn = new Set<string>();
  const disabledTimeFn = new Set<string>();
  walk(nodes, node => {
    const options = node.ui?.options || {};
    if (options.disabledDateFnKey) {
      disabledDateFn.add(options.disabledDateFnKey);
    }
    if (options.disabledTimeFnKey) {
      disabledTimeFn.add(options.disabledTimeFnKey);
    }
  });
  return { disabledDateFn: [...disabledDateFn], disabledTimeFn: [...disabledTimeFn] };
};

/** JSON part of the config (what can be exported as config.json) */
export const buildConfig = (state: BuilderState): Record<string, any> => {
  const config = clone(state.settings.config || {});
  Object.keys(config).forEach(key => {
    const value = config[key];
    if (value === undefined || value === null || (typeof value === 'object' && !Array.isArray(value) && !Object.keys(value).length)) {
      delete config[key];
    }
  });
  return config;
};

/** Config used by the live preview - adds no-op functions for referenced function keys */
export const buildPreviewConfig = (state: BuilderState): Record<string, any> => {
  const config = buildConfig(state);
  const fnKeys = referencedFunctionKeys(state.nodes);
  if (fnKeys.disabledDateFn.length) {
    config['disabledDateFn'] = Object.fromEntries(fnKeys.disabledDateFn.map(key => [key, () => false]));
  }
  if (fnKeys.disabledTimeFn.length) {
    config['disabledTimeFn'] = Object.fromEntries(fnKeys.disabledTimeFn.map(key => [key, () => ({})]));
  }
  return config;
};

// ==================== CODE SNIPPETS ====================

const indent = (text: string, spaces: number): string =>
  text
    .split('\n')
    .map((line, i) => (i === 0 ? line : ' '.repeat(spaces) + line))
    .join('\n');

export const buildAngularComponent = (state: BuilderState, componentName = 'GeneratedFormComponent'): string => {
  const schema = JSON.stringify(buildSchema(state), null, 2);
  const uischema = JSON.stringify(buildUiSchema(state), null, 2);
  const config = buildConfig(state);
  const fnKeys = referencedFunctionKeys(state.nodes);
  const configBody = JSON.stringify(config, null, 2).replace(/\n}$/, '');
  const fnParts: string[] = [];
  if (fnKeys.disabledDateFn.length) {
    fnParts.push(
      `  disabledDateFn: {\n${fnKeys.disabledDateFn.map(key => `    ${JSON.stringify(key)}: (current: Date) => false, // TODO implement`).join('\n')}\n  }`,
    );
  }
  if (fnKeys.disabledTimeFn.length) {
    fnParts.push(
      `  disabledTimeFn: {\n${fnKeys.disabledTimeFn.map(key => `    ${JSON.stringify(key)}: (current: Date | Date[]) => ({}), // TODO implement`).join('\n')}\n  }`,
    );
  }
  let configCode: string;
  if (fnParts.length) {
    const hasJsonEntries = Object.keys(config).length > 0;
    configCode = `${hasJsonEntries ? configBody + ',\n' : '{\n'}${fnParts.join(',\n')}\n}`;
  } else {
    configCode = JSON.stringify(config, null, 2);
  }
  const selector =
    'app-' +
    componentName
      .replace(/Component$/, '')
      .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
      .toLowerCase();

  return `import { Component } from '@angular/core';
import { Config, JsonFormsZorroModule, JsonSchema, ngZorroRenderers } from '@wojtek1150/jsonforms-zorro-wrapper';

@Component({
  selector: '${selector}',
  imports: [JsonFormsZorroModule],
  template: \`
    <jsonforms
      [schema]="schema"
      [uischema]="uischema"
      [renderers]="renderers"
      [config]="config"
      [(data)]="data"
      (errors)="errors = $event"
      (submitted)="onSubmit($event)"
      (canceled)="onCancel()"
    ></jsonforms>
  \`,
})
export class ${componentName} {
  readonly renderers = ngZorroRenderers;

  data: Record<string, any> = {};
  errors: unknown[] = [];

  readonly schema: JsonSchema = ${indent(schema, 2)};

  readonly uischema: any = ${indent(uischema, 2)};

  readonly config: Config = ${indent(configCode, 2)};

  onSubmit(data: Record<string, any>): void {
    console.log('Form submitted', data);
  }

  onCancel(): void {
    console.log('Form canceled');
  }
}
`;
};

export interface FormBundle {
  $builder: string;
  schema: Record<string, any>;
  uischema: Record<string, any>;
  config: Record<string, any>;
  data?: Record<string, any>;
}

export const BUNDLE_MARKER = 'jsonforms-zorro-builder@1';

export const buildBundle = (state: BuilderState, data?: Record<string, any>): FormBundle => ({
  $builder: BUNDLE_MARKER,
  schema: buildSchema(state),
  uischema: buildUiSchema(state),
  config: buildConfig(state),
  ...(data && Object.keys(data).length ? { data } : {}),
});
