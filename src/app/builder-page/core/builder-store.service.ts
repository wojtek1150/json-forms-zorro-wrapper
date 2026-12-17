import { computed, effect, Injectable, signal } from '@angular/core';
import { BuilderNode, BuilderState, createEmptySettings, FieldRef, FormSettings, isControlType, NodeType } from './model';
import { createNode, SAMPLE_MENTION_USERS, typeLabel } from './palette';
import {
  canContain,
  childContextOf,
  clone,
  cloneWithNewIds,
  contextOf,
  controlsInContext,
  fieldsInContext,
  findLocation,
  findNode,
  isDescendant,
  PROPERTY_NAME_PATTERN,
  renameScopeInRules,
  uniqueName,
  walk,
} from './tree';
import { buildBundle, buildConfig, buildPreviewConfig, buildSchema, buildUiSchema } from './generator';
import { importForm, ImportResult } from './importer';

const STORAGE_KEY = 'jfz-form-builder-state-v1';
const MAX_HISTORY = 100;
const COALESCE_MS = 800;

export type DragPayload = { kind: 'palette'; type: NodeType } | { kind: 'node'; id: string; type: NodeType };

export interface DropTarget {
  parentId: string | null;
  index: number;
}

@Injectable()
export class BuilderStore {
  // ==================== STATE ====================
  readonly state = signal<BuilderState>(this.restore());
  readonly selectedId = signal<string | null>(null);
  readonly previewData = signal<Record<string, any>>({});

  /** drag & drop */
  readonly dragging = signal<DragPayload | null>(null);
  readonly dropTarget = signal<DropTarget | null>(null);

  readonly nodes = computed(() => this.state().nodes);
  readonly settings = computed(() => this.state().settings);
  readonly selectedNode = computed(() => {
    const id = this.selectedId();
    return id ? findNode(this.state().nodes, id) : null;
  });
  readonly selectedParent = computed(() => {
    const id = this.selectedId();
    return id ? (findLocation(this.state().nodes, id)?.parent ?? null) : null;
  });

  readonly schema = computed(() => buildSchema(this.state()));
  readonly uischema = computed(() => buildUiSchema(this.state()));
  readonly config = computed(() => buildConfig(this.state()));
  readonly previewConfig = computed(() => buildPreviewConfig(this.state()));
  readonly stats = computed(() => {
    let controls = 0;
    let layouts = 0;
    walk(this.state().nodes, node => (isControlType(node.type) ? controls++ : layouts++));
    return { controls, layouts };
  });

  // ==================== HISTORY ====================
  private past: string[] = [];
  private future: string[] = [];
  private lastCommit = { key: '', time: 0 };
  readonly canUndo = signal(false);
  readonly canRedo = signal(false);

  constructor() {
    effect(() => {
      const state = this.state();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // storage is not available (private mode / quota) - ignore
      }
    });
  }

  private restore(): BuilderState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as BuilderState;
        if (Array.isArray(parsed.nodes) && parsed.settings) {
          return { nodes: parsed.nodes, settings: { ...createEmptySettings(), ...parsed.settings } };
        }
      }
    } catch {
      // corrupted storage - start from scratch
    }
    return { nodes: [], settings: createEmptySettings() };
  }

  /**
   * Applies a mutation on a deep copy of the state and records undo history.
   * Subsequent calls with the same `coalesceKey` (e.g. typing in a single input) are merged into one history entry.
   */
  mutate(fn: (draft: BuilderState) => void, coalesceKey?: string): void {
    const current = this.state();
    const draft = clone(current);
    fn(draft);
    const now = Date.now();
    const merge = !!coalesceKey && this.lastCommit.key === coalesceKey && now - this.lastCommit.time < COALESCE_MS;
    if (!merge) {
      this.past.push(JSON.stringify(current));
      if (this.past.length > MAX_HISTORY) {
        this.past.shift();
      }
    }
    this.lastCommit = { key: coalesceKey || '', time: now };
    this.future = [];
    this.state.set(draft);
    this.updateHistoryFlags();
  }

  undo(): void {
    const previous = this.past.pop();
    if (previous) {
      this.future.push(JSON.stringify(this.state()));
      this.state.set(JSON.parse(previous));
      this.lastCommit = { key: '', time: 0 };
      this.ensureSelectionExists();
      this.updateHistoryFlags();
    }
  }

  redo(): void {
    const next = this.future.pop();
    if (next) {
      this.past.push(JSON.stringify(this.state()));
      this.state.set(JSON.parse(next));
      this.lastCommit = { key: '', time: 0 };
      this.ensureSelectionExists();
      this.updateHistoryFlags();
    }
  }

  private updateHistoryFlags(): void {
    this.canUndo.set(this.past.length > 0);
    this.canRedo.set(this.future.length > 0);
  }

  private ensureSelectionExists(): void {
    const id = this.selectedId();
    if (id && !findNode(this.state().nodes, id)) {
      this.selectedId.set(null);
    }
  }

  // ==================== QUERIES ====================

  select(id: string | null): void {
    this.selectedId.set(id);
  }

  canDrop(payload: DragPayload, parentId: string | null): boolean {
    const nodes = this.state().nodes;
    const parent = parentId ? findNode(nodes, parentId) : null;
    if (parentId && !parent) {
      return false;
    }
    if (!canContain(parent ? parent.type : null, payload.type)) {
      return false;
    }
    if (payload.kind === 'node') {
      if (payload.id === parentId) {
        return false;
      }
      const moving = findNode(nodes, payload.id);
      if (!moving || (parentId && isDescendant(moving, parentId))) {
        return false;
      }
    }
    return true;
  }

  /** Fields (controls) that can be referenced from rules of the given node */
  fieldsForRules(nodeId: string | null): FieldRef[] {
    const nodes = this.state().nodes;
    const context = nodeId ? contextOf(nodes, nodeId) : null;
    return fieldsInContext(nodes, context).filter(field => field.node.id !== nodeId);
  }

  isNameTaken(nodeId: string, name: string): boolean {
    const nodes = this.state().nodes;
    const context = contextOf(nodes, nodeId);
    return controlsInContext(nodes, context).some(node => node.id !== nodeId && node.name === name);
  }

  // ==================== COMMANDS ====================

  add(type: NodeType, parentId: string | null = null, index?: number): string | null {
    if (!this.canDrop({ kind: 'palette', type }, parentId)) {
      return null;
    }
    let createdId: string = null;
    this.mutate(draft => {
      const parent = parentId ? findNode(draft.nodes, parentId) : null;
      const siblings = parent ? (parent.children ??= []) : draft.nodes;
      const taken = new Set(controlsInContext(draft.nodes, childContextOf(draft.nodes, parentId)).map(n => n.name));
      const node = createNode(type, base => uniqueName(taken, base));
      this.ensureConfigFor(node, draft.settings);
      siblings.splice(index ?? siblings.length, 0, node);
      createdId = node.id;
    });
    this.selectedId.set(createdId);
    return createdId;
  }

  /** Adds element next to the selection (or into selected container) - used by click on palette */
  addSmart(type: NodeType): string | null {
    const selected = this.selectedNode();
    if (selected) {
      if (selected.children && this.canDrop({ kind: 'palette', type }, selected.id)) {
        return this.add(type, selected.id);
      }
      const location = findLocation(this.state().nodes, selected.id);
      const parentId = location.parent?.id ?? null;
      if (this.canDrop({ kind: 'palette', type }, parentId)) {
        return this.add(type, parentId, location.index + 1);
      }
      // walk up until the type fits
      for (const ancestor of this.ancestorsOf(selected.id).reverse()) {
        if (this.canDrop({ kind: 'palette', type }, ancestor.id)) {
          return this.add(type, ancestor.id);
        }
      }
    }
    return this.add(type, null);
  }

  private ancestorsOf(id: string): BuilderNode[] {
    const result: BuilderNode[] = [];
    let location = findLocation(this.state().nodes, id);
    while (location?.parent) {
      result.unshift(location.parent);
      location = findLocation(this.state().nodes, location.parent.id);
    }
    return result;
  }

  move(id: string, parentId: string | null, index: number): void {
    const node = findNode(this.state().nodes, id);
    if (!node || !this.canDrop({ kind: 'node', id, type: node.type }, parentId)) {
      return;
    }
    this.mutate(draft => {
      const from = findLocation(draft.nodes, id);
      const oldContext = contextOf(draft.nodes, id);
      const newContext = childContextOf(draft.nodes, parentId);
      const sameList = (from.parent?.id ?? null) === parentId;
      from.siblings.splice(from.index, 1);
      const parent = parentId ? findNode(draft.nodes, parentId) : null;
      const siblings = parent ? (parent.children ??= []) : draft.nodes;
      const targetIndex = sameList && from.index < index ? index - 1 : index;
      siblings.splice(Math.max(0, Math.min(targetIndex, siblings.length)), 0, from.node);
      if (oldContext !== newContext) {
        this.fixNamesAfterMove(draft, from.node, newContext);
      }
    });
  }

  /** Make names unique in the new data context after moving a subtree */
  private fixNamesAfterMove(draft: BuilderState, moved: BuilderNode, context: string | null): void {
    const movedControls = new Set<BuilderNode>();
    const collect = (node: BuilderNode) => {
      if (isControlType(node.type)) {
        movedControls.add(node);
      }
      if (node.type !== 'array') {
        node.children?.forEach(collect);
      }
    };
    collect(moved);
    const others = controlsInContext(draft.nodes, context).filter(node => !movedControls.has(node));
    const taken = new Set(others.map(node => node.name));
    movedControls.forEach(node => {
      if (taken.has(node.name)) {
        node.name = uniqueName(taken, node.name);
      }
      taken.add(node.name);
    });
  }

  moveBy(id: string, delta: number): void {
    const location = findLocation(this.state().nodes, id);
    if (!location) {
      return;
    }
    const target = location.index + delta;
    if (target < 0 || target >= location.siblings.length) {
      return;
    }
    this.mutate(draft => {
      const loc = findLocation(draft.nodes, id);
      const [node] = loc.siblings.splice(loc.index, 1);
      loc.siblings.splice(target, 0, node);
    });
  }

  remove(id: string): void {
    const location = findLocation(this.state().nodes, id);
    if (!location) {
      return;
    }
    const nextSelection = location.siblings[location.index + 1]?.id ?? location.siblings[location.index - 1]?.id ?? location.parent?.id ?? null;
    this.mutate(draft => {
      const loc = findLocation(draft.nodes, id);
      loc.siblings.splice(loc.index, 1);
    });
    if (this.selectedId() === id || !findNode(this.state().nodes, this.selectedId() ?? '')) {
      this.selectedId.set(nextSelection);
    }
  }

  duplicate(id: string): void {
    let newId: string = null;
    this.mutate(draft => {
      const loc = findLocation(draft.nodes, id);
      if (!loc) {
        return;
      }
      const copy = cloneWithNewIds(loc.node);
      const context = contextOf(draft.nodes, id);
      const taken = new Set(controlsInContext(draft.nodes, context).map(node => node.name));
      const rename = (node: BuilderNode) => {
        if (isControlType(node.type)) {
          node.name = uniqueName(taken, node.name);
          taken.add(node.name);
        }
        if (node.type !== 'array') {
          node.children?.forEach(rename);
        }
      };
      rename(copy);
      if (copy.ui?.label && !isControlType(copy.type)) {
        copy.ui.label = `${copy.ui.label} (copy)`;
      }
      loc.siblings.splice(loc.index + 1, 0, copy);
      newId = copy.id;
    });
    if (newId) {
      this.selectedId.set(newId);
    }
  }

  /** Generic update of a node */
  updateNode(id: string, fn: (node: BuilderNode) => void, coalesceKey?: string): void {
    this.mutate(
      draft => {
        const node = findNode(draft.nodes, id);
        if (node) {
          fn(node);
        }
      },
      coalesceKey ? `${id}:${coalesceKey}` : undefined,
    );
  }

  setUi(id: string, key: string, value: any): void {
    this.updateNode(
      id,
      node => {
        if (value === undefined) {
          delete node.ui[key];
        } else {
          node.ui[key] = value;
        }
      },
      `ui.${key}`,
    );
  }

  setOption(id: string, key: string, value: any): void {
    this.updateNode(
      id,
      node => {
        const options = { ...(node.ui.options || {}) };
        if (value === undefined || value === null || value === '') {
          delete options[key];
        } else {
          options[key] = value;
        }
        if (Object.keys(options).length) {
          node.ui.options = options;
        } else {
          delete node.ui.options;
        }
      },
      `options.${key}`,
    );
  }

  setSchema(id: string, key: string, value: any): void {
    this.updateNode(
      id,
      node => {
        node.schema ??= {};
        if (value === undefined || value === null || value === '' || (typeof value === 'number' && isNaN(value))) {
          delete node.schema[key];
        } else {
          node.schema[key] = value;
        }
      },
      `schema.${key}`,
    );
  }

  /** Renames a property; returns error message or null */
  rename(id: string, name: string): string | null {
    const node = findNode(this.state().nodes, id);
    if (!node || node.name === name) {
      return null;
    }
    if (!PROPERTY_NAME_PATTERN.test(name)) {
      return 'Use letters, digits, "_", "$" or "-" and do not start with a digit.';
    }
    if (this.isNameTaken(id, name)) {
      return `Property "${name}" already exists in this form.`;
    }
    const oldScope = `#/properties/${node.name}`;
    this.mutate(draft => {
      const target = findNode(draft.nodes, id);
      target.name = name;
      const context = contextOf(draft.nodes, id);
      const scopeNodes = context ? findNode(draft.nodes, context).children : draft.nodes;
      renameScopeInRules(scopeNodes, oldScope, `#/properties/${name}`);
    }, `${id}:name`);
    return null;
  }

  addCategory(parentId: string): void {
    const parent = findNode(this.state().nodes, parentId);
    if (!parent) {
      return;
    }
    const prefix = parent.type === 'stepper' ? 'Step' : 'Tab';
    const id = this.add('category', parentId);
    if (id) {
      this.updateNode(id, node => (node.ui.label = `${prefix} ${(parent.children?.length ?? 0) + 1}`));
    }
  }

  /** Converts a control into another control type, keeping name/label/rule */
  changeType(id: string, type: NodeType): void {
    this.mutate(draft => {
      const loc = findLocation(draft.nodes, id);
      if (!loc || !isControlType(loc.node.type) || !isControlType(type)) {
        return;
      }
      const old = loc.node;
      const fresh = createNode(type, () => old.name);
      fresh.id = old.id;
      fresh.required = old.required;
      ['label', 'description', 'rule', 'messageBox', 'labelIcon', 'additionalClasses'].forEach(key => {
        if (old.ui[key] !== undefined) {
          fresh.ui[key] = old.ui[key];
        }
      });
      // keep options list when switching between choice controls
      const oldEnum = old.schema?.['enum'] ?? old.schema?.['items']?.['enum'];
      const oldOneOf = old.schema?.['oneOf'] ?? old.schema?.['items']?.['oneOf'];
      if (oldEnum || oldOneOf) {
        const target = fresh.schema?.['items']?.['enum'] ? fresh.schema['items'] : fresh.schema?.['enum'] ? fresh.schema : null;
        if (target) {
          delete target['enum'];
          if (oldOneOf && type !== 'radio') {
            target['oneOf'] = oldOneOf;
          } else {
            target['enum'] = oldEnum ?? oldOneOf.map(o => o.const);
          }
        }
      }
      if (old.children && fresh.children) {
        fresh.children = old.children;
      }
      this.ensureConfigFor(fresh, draft.settings);
      loc.siblings[loc.index] = fresh;
    });
  }

  updateSettings(fn: (settings: FormSettings) => void, coalesceKey?: string): void {
    this.mutate(draft => fn(draft.settings), coalesceKey ? `settings:${coalesceKey}` : undefined);
  }

  clear(): void {
    this.mutate(draft => {
      draft.nodes = [];
      draft.settings = createEmptySettings();
    });
    this.selectedId.set(null);
    this.previewData.set({});
  }

  load(result: ImportResult | BuilderState): void {
    const state = 'state' in result ? result.state : result;
    this.mutate(draft => {
      draft.nodes = state.nodes;
      draft.settings = state.settings;
    });
    this.selectedId.set(null);
  }

  importForm(schema: any, uischema: any, config?: any): ImportResult {
    const result = importForm(schema, uischema, config);
    this.load(result);
    return result;
  }

  bundle() {
    return buildBundle(this.state(), this.previewData());
  }

  /** Adds sample dictionary entries so freshly dropped controls work in the preview */
  private ensureConfigFor(node: BuilderNode, settings: FormSettings): void {
    if (node.type === 'mention') {
      const key = node.ui.options?.mentionKey || 'users';
      settings.config['mentionDictionary'] ??= {};
      if (!settings.config['mentionDictionary'][key]) {
        settings.config['mentionDictionary'][key] = clone(SAMPLE_MENTION_USERS);
      }
    }
  }

  describe(node: BuilderNode): string {
    return node.ui?.label || node.name || typeLabel(node.type);
  }
}
