import { BuilderNode, isControlType, NodeType, PaletteGroup, PaletteItem } from './model';

export const createId = (): string => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

const DEFAULT_OPTIONS = ['Option 1', 'Option 2', 'Option 3'];

export const SAMPLE_COUNTRIES = [
  { country: 'Poland', iso: 'PL' },
  { country: 'Germany', iso: 'DE' },
  { country: 'Spain', iso: 'ES' },
  { country: 'Italy', iso: 'IT' },
  { country: 'United Kingdom', iso: 'GB' },
  { country: 'United States', iso: 'US' },
];

export const SAMPLE_MENTION_USERS = [
  { name: 'John Doe', email: 'john.doe@example.com', avatar: 'https://i.pravatar.cc/400?img=50' },
  { name: 'Jane Doe', email: 'jane.doe@example.com', avatar: 'https://i.pravatar.cc/400?img=51' },
  { name: 'Lucy Green', email: 'lucy.green@example.com' },
];

interface PaletteDefinition extends PaletteItem {
  /** Base for the generated property name */
  baseName?: string;
  schema?: () => Record<string, any>;
  ui: () => Record<string, any>;
  children?: () => BuilderNode[];
}

const category = (label: string): BuilderNode => ({ id: createId(), type: 'category', ui: { label }, children: [] });

const DEFINITIONS: PaletteDefinition[] = [
  // ---------- BASIC ----------
  {
    type: 'text',
    label: 'Text',
    icon: 'font-size',
    group: 'Basic',
    hint: 'Single line text input',
    baseName: 'text',
    schema: () => ({ type: 'string' }),
    ui: () => ({ label: 'Text field', placeholder: '' }),
  },
  {
    type: 'textarea',
    label: 'Textarea',
    icon: 'file-text',
    group: 'Basic',
    hint: 'Multi line text (options.multi)',
    baseName: 'textarea',
    schema: () => ({ type: 'string' }),
    ui: () => ({ label: 'Textarea', placeholder: '', options: { multi: true, minRows: 3, maxRows: 6 } }),
  },
  {
    type: 'email',
    label: 'Email',
    icon: 'mail',
    group: 'Basic',
    hint: 'Text input with email format validation',
    baseName: 'email',
    schema: () => ({ type: 'string', format: 'email' }),
    ui: () => ({ label: 'Email', placeholder: 'name@example.com' }),
  },
  {
    type: 'password',
    label: 'Password',
    icon: 'lock',
    group: 'Basic',
    hint: 'Masked text input (options.format = password)',
    baseName: 'password',
    schema: () => ({ type: 'string', minLength: 8 }),
    ui: () => ({ label: 'Password', placeholder: '', options: { format: 'password' } }),
  },
  {
    type: 'number',
    label: 'Number',
    icon: 'field-number',
    group: 'Basic',
    hint: 'Decimal number input',
    baseName: 'number',
    schema: () => ({ type: 'number' }),
    ui: () => ({ label: 'Number', placeholder: '' }),
  },
  {
    type: 'integer',
    label: 'Integer',
    icon: 'number',
    group: 'Basic',
    hint: 'Whole number input',
    baseName: 'integer',
    schema: () => ({ type: 'integer' }),
    ui: () => ({ label: 'Integer', placeholder: '' }),
  },
  {
    type: 'checkbox',
    label: 'Checkbox',
    icon: 'check-square',
    group: 'Basic',
    hint: 'Boolean checkbox',
    baseName: 'checkbox',
    schema: () => ({ type: 'boolean' }),
    ui: () => ({ label: 'I agree' }),
  },
  {
    type: 'toggle',
    label: 'Toggle',
    icon: 'poweroff',
    group: 'Basic',
    hint: 'Boolean switch (options.toggle)',
    baseName: 'toggle',
    schema: () => ({ type: 'boolean' }),
    ui: () => ({ label: 'Enabled', options: { toggle: true } }),
  },
  // ---------- CHOICE ----------
  {
    type: 'select',
    label: 'Select',
    icon: 'down-square',
    group: 'Choice',
    hint: 'Dropdown with single value (enum / oneOf)',
    baseName: 'select',
    schema: () => ({ type: 'string', enum: [...DEFAULT_OPTIONS] }),
    ui: () => ({ label: 'Select', placeholder: 'Choose...' }),
  },
  {
    type: 'radio',
    label: 'Radio',
    icon: 'check-circle',
    group: 'Choice',
    hint: 'Radio group (options.format = radio)',
    baseName: 'radio',
    schema: () => ({ type: 'string', enum: [...DEFAULT_OPTIONS] }),
    ui: () => ({ label: 'Radio', options: { format: 'radio' } }),
  },
  {
    type: 'radioButton',
    label: 'Radio buttons',
    icon: 'border-outer',
    group: 'Choice',
    hint: 'Segmented radio buttons (options.format = radio-button)',
    baseName: 'radioButton',
    schema: () => ({ type: 'string', enum: [...DEFAULT_OPTIONS] }),
    ui: () => ({ label: 'Radio buttons', options: { format: 'radio-button' } }),
  },
  {
    type: 'multiselect',
    label: 'Multiselect',
    icon: 'tags',
    group: 'Choice',
    hint: 'Select with many values (options.format = multiselect)',
    baseName: 'multiselect',
    schema: () => ({ type: 'array', uniqueItems: true, items: { type: 'string', enum: [...DEFAULT_OPTIONS] } }),
    ui: () => ({ label: 'Multiselect', placeholder: 'Choose...', options: { format: 'multiselect' } }),
  },
  {
    type: 'checkboxGroup',
    label: 'Checkbox group',
    icon: 'ordered-list',
    group: 'Choice',
    hint: 'Many checkboxes (array with uniqueItems)',
    baseName: 'checkboxGroup',
    schema: () => ({ type: 'array', uniqueItems: true, items: { type: 'string', enum: [...DEFAULT_OPTIONS] } }),
    ui: () => ({ label: 'Checkbox group' }),
  },
  {
    type: 'slider',
    label: 'Slider',
    icon: 'sliders',
    group: 'Choice',
    hint: 'Range slider (options.slider, needs minimum and maximum)',
    baseName: 'slider',
    schema: () => ({ type: 'number', minimum: 0, maximum: 100, default: 50 }),
    ui: () => ({ label: 'Slider', options: { slider: true } }),
  },
  // ---------- DATE ----------
  {
    type: 'date',
    label: 'Date',
    icon: 'calendar',
    group: 'Date & time',
    hint: 'Date picker (format = date)',
    baseName: 'date',
    schema: () => ({ type: 'string', format: 'date' }),
    ui: () => ({ label: 'Date', placeholder: '', options: { dateFormat: 'yyyy-MM-dd', saveFormat: 'yyyy-MM-dd' } }),
  },
  {
    type: 'datetime',
    label: 'Date & time',
    icon: 'field-time',
    group: 'Date & time',
    hint: 'Date picker with time (options.showTime)',
    baseName: 'dateTime',
    schema: () => ({ type: 'string' }),
    ui: () => ({
      label: 'Date & time',
      placeholder: '',
      options: { format: 'date', showTime: true, dateFormat: 'yyyy-MM-dd HH:mm', saveFormat: "yyyy-MM-dd'T'HH:mm:ss" },
    }),
  },
  {
    type: 'dateRange',
    label: 'Date range',
    icon: 'schedule',
    group: 'Date & time',
    hint: 'Range picker (options.format = dateRange)',
    baseName: 'dateRange',
    schema: () => ({ type: 'array', items: { type: 'string' } }),
    ui: () => ({ label: 'Date range', options: { format: 'dateRange', dateFormat: 'yyyy-MM-dd', saveFormat: 'yyyy-MM-dd' } }),
  },
  // ---------- ADVANCED ----------
  {
    type: 'wysiwyg',
    label: 'Rich text',
    icon: 'edit',
    group: 'Advanced',
    hint: 'WYSIWYG editor (options.wysiwyg)',
    baseName: 'richText',
    schema: () => ({ type: 'string' }),
    ui: () => ({ label: 'Rich text', placeholder: '', options: { wysiwyg: true } }),
  },
  {
    type: 'array',
    label: 'Repeater (array)',
    icon: 'unordered-list',
    group: 'Advanced',
    hint: 'List of objects - drop controls inside to build the item',
    baseName: 'items',
    schema: () => ({ type: 'array', items: { type: 'object' } }),
    ui: () => ({ label: 'Items' }),
    children: () => [],
  },
  {
    type: 'mention',
    label: 'Mention',
    icon: 'user-add',
    group: 'Advanced',
    hint: 'Users picker based on config.mentionDictionary',
    baseName: 'mentions',
    schema: () => ({ type: 'array', uniqueItems: true, items: { type: 'string' } }),
    ui: () => ({ label: 'Users', placeholder: 'Type @ to mention', options: { format: 'mention', mentionKey: 'users', returnValueKey: 'email' } }),
  },
  {
    type: 'countryIso',
    label: 'Country',
    icon: 'global',
    group: 'Advanced',
    hint: 'Country select that also stores ISO code',
    baseName: 'country',
    schema: () => ({ type: 'string' }),
    ui: () => ({
      label: 'Country',
      placeholder: 'Select country',
      options: { format: 'country-iso', isoKey: 'Iso', countriesList: [...SAMPLE_COUNTRIES] },
    }),
  },
  {
    type: 'image',
    label: 'Image upload',
    icon: 'picture',
    group: 'Advanced',
    hint: 'Image upload (requires uploadUrl and JFZImageRendererService)',
    baseName: 'image',
    schema: () => ({ type: 'string' }),
    ui: () => ({
      label: 'Image',
      options: {
        format: 'image',
        uploadUrl: 'https://example.com/upload',
        deleteUrl: 'https://example.com/delete',
        hint: 'You can upload JPG, PNG or GIF file',
        maxImageSizeMB: 2,
      },
    }),
  },
  {
    type: 'googlePlaces',
    label: 'Google Places',
    icon: 'environment',
    group: 'Advanced',
    hint: 'Address autocomplete (requires JZW_GOOGLE_PLACES_API_KEY)',
    baseName: 'address',
    schema: () => ({ type: 'string' }),
    ui: () => ({ label: 'Address', placeholder: 'Start typing address', options: { format: 'google-places', withPlaceId: true } }),
  },
  // ---------- LAYOUTS ----------
  {
    type: 'vertical',
    label: 'Vertical',
    icon: 'column-height',
    group: 'Layout',
    hint: 'Elements one under another',
    ui: () => ({}),
    children: () => [],
  },
  {
    type: 'horizontal',
    label: 'Horizontal',
    icon: 'column-width',
    group: 'Layout',
    hint: 'Elements side by side (columns)',
    ui: () => ({}),
    children: () => [],
  },
  {
    type: 'group',
    label: 'Group',
    icon: 'group',
    group: 'Layout',
    hint: 'Section with title and description',
    ui: () => ({ label: 'Section' }),
    children: () => [],
  },
  {
    type: 'card',
    label: 'Card',
    icon: 'credit-card',
    group: 'Layout',
    hint: 'Section rendered as nz-card',
    ui: () => ({ label: 'Card' }),
    children: () => [],
  },
  {
    type: 'tabs',
    label: 'Tabs',
    icon: 'folder',
    group: 'Layout',
    hint: 'Categorization rendered as tabs',
    ui: () => ({}),
    children: () => [category('Tab 1'), category('Tab 2')],
  },
  {
    type: 'stepper',
    label: 'Stepper',
    icon: 'ordered-list',
    group: 'Layout',
    hint: 'Wizard with steps (Categorization, variant = stepper)',
    ui: () => ({
      options: {
        variant: 'stepper',
        showNavButtons: true,
        stepperDirection: 'horizontal',
        nextLabel: 'Next',
        previousLabel: 'Previous',
        submitLabel: 'Submit',
      },
    }),
    children: () => [category('Step 1'), category('Step 2')],
  },
  {
    type: 'category',
    label: 'Tab / Step',
    icon: 'folder-add',
    group: 'Layout',
    hint: 'Single tab or step - drop into Tabs or Stepper',
    ui: () => ({ label: 'New tab' }),
    children: () => [],
  },
];

const DEFINITION_MAP = new Map<NodeType, PaletteDefinition>(DEFINITIONS.map(d => [d.type, d]));

export const PALETTE_GROUPS: PaletteGroup[] = ['Basic', 'Choice', 'Date & time', 'Advanced', 'Layout'];

export const PALETTE: PaletteItem[] = DEFINITIONS.map(({ type, label, icon, group, hint }) => ({ type, label, icon, group, hint }));

export const paletteItem = (type: NodeType): PaletteItem => DEFINITION_MAP.get(type);

export const typeLabel = (type: NodeType): string => DEFINITION_MAP.get(type)?.label ?? type;

export const typeIcon = (type: NodeType): string => DEFINITION_MAP.get(type)?.icon ?? 'question';

export const baseNameFor = (type: NodeType): string => DEFINITION_MAP.get(type)?.baseName ?? 'field';

/**
 * Creates a new node with default values for the given palette type.
 *
 * @param uniqueName - function that returns a free property name for the given base
 */
export const createNode = (type: NodeType, uniqueName: (base: string) => string): BuilderNode => {
  const def = DEFINITION_MAP.get(type);
  if (!def) {
    throw new Error(`Unknown node type ${type}`);
  }
  const node: BuilderNode = { id: createId(), type, ui: def.ui() };
  if (isControlType(type)) {
    node.name = uniqueName(def.baseName ?? 'field');
    node.schema = def.schema ? def.schema() : { type: 'string' };
    node.required = false;
  }
  if (def.children) {
    node.children = def.children();
  }
  return node;
};
