export type ControlType =
  | 'text'
  | 'email'
  | 'password'
  | 'textarea'
  | 'number'
  | 'integer'
  | 'slider'
  | 'checkbox'
  | 'toggle'
  | 'date'
  | 'datetime'
  | 'dateRange'
  | 'select'
  | 'radio'
  | 'radioButton'
  | 'multiselect'
  | 'checkboxGroup'
  | 'wysiwyg'
  | 'mention'
  | 'image'
  | 'googlePlaces'
  | 'countryIso'
  | 'array';

export type LayoutType = 'vertical' | 'horizontal' | 'group' | 'card' | 'tabs' | 'stepper' | 'category';

export type NodeType = ControlType | LayoutType;

/**
 * Single element of the form tree.
 * Controls own a property schema (`schema`) and a property `name`,
 * layouts (and the `array` control) own `children`.
 */
export interface BuilderNode {
  id: string;
  type: NodeType;
  /** Property key in the form data (controls only) */
  name?: string;
  /** Adds the property to `required` list of the parent object schema (controls only) */
  required?: boolean;
  /** JSON schema of the property (controls only). For `array` the `items.properties` part is generated from children */
  schema?: Record<string, any>;
  /** UI schema element without `type`, `scope` and `elements` */
  ui: Record<string, any>;
  /** Children of layouts and of the `array` control (array item detail) */
  children?: BuilderNode[];
}

export interface FormSettings {
  /** Root layout label */
  label?: string;
  /** Root layout description */
  description?: string;
  /** Root layout options (submitLabel, cancelLabel, html...) */
  rootOptions: Record<string, any>;
  /** JSON serializable part of the JsonForms config */
  config: Record<string, any>;
  /** Root schema keys other than type/properties/required (title, description, additionalProperties, definitions...) */
  schemaExtras: Record<string, any>;
  /** Schema properties that are not bound to any control (kept on import / export) */
  extraProperties: Record<string, any>;
  /** Required entries for extraProperties */
  extraRequired: string[];
}

export interface BuilderState {
  nodes: BuilderNode[];
  settings: FormSettings;
}

export type PaletteGroup = 'Basic' | 'Choice' | 'Date & time' | 'Advanced' | 'Layout';

export interface PaletteItem {
  type: NodeType;
  label: string;
  icon: string;
  group: PaletteGroup;
  hint: string;
}

export const LAYOUT_TYPES: LayoutType[] = ['vertical', 'horizontal', 'group', 'card', 'tabs', 'stepper', 'category'];

export const isLayoutType = (type: NodeType): type is LayoutType => (LAYOUT_TYPES as string[]).includes(type);

export const isControlType = (type: NodeType): type is ControlType => !isLayoutType(type);

export const isContainerType = (type: NodeType): boolean => isLayoutType(type) || type === 'array';

export const createEmptySettings = (): FormSettings => ({
  rootOptions: {},
  config: {
    showRequiredAsterisk: true,
  },
  schemaExtras: {},
  extraProperties: {},
  extraRequired: [],
});

export interface FieldRef {
  /** `#/properties/<name>` scope */
  scope: string;
  name: string;
  label: string;
  node: BuilderNode;
}
