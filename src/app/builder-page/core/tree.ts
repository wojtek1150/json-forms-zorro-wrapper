import { BuilderNode, FieldRef, isControlType, NodeType } from './model';
import { createId } from './palette';

export const clone = <T>(value: T): T => (value === undefined ? value : JSON.parse(JSON.stringify(value)));

export interface NodeLocation {
  node: BuilderNode;
  parent: BuilderNode | null;
  siblings: BuilderNode[];
  index: number;
  depth: number;
}

export const walk = (
  nodes: BuilderNode[],
  fn: (node: BuilderNode, parent: BuilderNode | null, depth: number) => void,
  parent: BuilderNode = null,
  depth = 0,
) => {
  nodes.forEach(node => {
    fn(node, parent, depth);
    if (node.children) {
      walk(node.children, fn, node, depth + 1);
    }
  });
};

export const findLocation = (nodes: BuilderNode[], id: string, parent: BuilderNode = null, depth = 0): NodeLocation | null => {
  for (let index = 0; index < nodes.length; index++) {
    const node = nodes[index];
    if (node.id === id) {
      return { node, parent, siblings: nodes, index, depth };
    }
    if (node.children) {
      const found = findLocation(node.children, id, node, depth + 1);
      if (found) {
        return found;
      }
    }
  }
  return null;
};

export const findNode = (nodes: BuilderNode[], id: string): BuilderNode | null => findLocation(nodes, id)?.node ?? null;

export const isDescendant = (ancestor: BuilderNode, id: string): boolean => {
  if (!ancestor.children) {
    return false;
  }
  return ancestor.children.some(child => child.id === id || isDescendant(child, id));
};

/** Returns path of ancestors (root first) of the node with given id */
export const ancestorsOf = (nodes: BuilderNode[], id: string): BuilderNode[] => {
  const path: BuilderNode[] = [];
  const visit = (list: BuilderNode[]): boolean => {
    for (const node of list) {
      if (node.id === id) {
        return true;
      }
      if (node.children) {
        path.push(node);
        if (visit(node.children)) {
          return true;
        }
        path.pop();
      }
    }
    return false;
  };
  return visit(nodes) ? path : [];
};

/**
 * Data context of a node: id of the nearest `array` ancestor (its item object), or null for the root object.
 */
export const contextOf = (nodes: BuilderNode[], id: string | null): string | null => {
  if (!id) {
    return null;
  }
  const ancestors = ancestorsOf(nodes, id);
  for (let i = ancestors.length - 1; i >= 0; i--) {
    if (ancestors[i].type === 'array') {
      return ancestors[i].id;
    }
  }
  return null;
};

/** Context in which children of the given container live */
export const childContextOf = (nodes: BuilderNode[], parentId: string | null): string | null => {
  if (!parentId) {
    return null;
  }
  const parent = findNode(nodes, parentId);
  if (parent?.type === 'array') {
    return parent.id;
  }
  return contextOf(nodes, parentId);
};

/** Controls bound to properties of a single data object (does not enter nested arrays) */
export const controlsOfList = (list: BuilderNode[]): BuilderNode[] => {
  const result: BuilderNode[] = [];
  const visit = (items: BuilderNode[]) =>
    items.forEach(node => {
      if (isControlType(node.type)) {
        result.push(node);
      } else if (node.children) {
        visit(node.children);
      }
    });
  visit(list);
  return result;
};

export const controlsInContext = (nodes: BuilderNode[], contextId: string | null): BuilderNode[] => {
  if (!contextId) {
    return controlsOfList(nodes);
  }
  const arrayNode = findNode(nodes, contextId);
  return arrayNode?.children ? controlsOfList(arrayNode.children) : [];
};

export const fieldsInContext = (nodes: BuilderNode[], contextId: string | null): FieldRef[] =>
  controlsInContext(nodes, contextId).map(node => ({
    scope: `#/properties/${node.name}`,
    name: node.name,
    label: node.ui?.label || node.name,
    node,
  }));

export const uniqueName = (taken: Set<string>, base: string): string => {
  const cleanBase = toPropertyName(base) || 'field';
  if (!taken.has(cleanBase)) {
    return cleanBase;
  }
  let counter = 2;
  while (taken.has(`${cleanBase}${counter}`)) {
    counter++;
  }
  return `${cleanBase}${counter}`;
};

/** "First name!" -> "firstName" */
export const toPropertyName = (text: string): string => {
  const words = (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9_ ]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) {
    return '';
  }
  const name = words
    .map((word, i) => (i === 0 ? word.charAt(0).toLowerCase() + word.slice(1) : word.charAt(0).toUpperCase() + word.slice(1)))
    .join('');
  return /^[0-9]/.test(name) ? `_${name}` : name;
};

export const PROPERTY_NAME_PATTERN = /^[A-Za-z_$][A-Za-z0-9_$-]*$/;

/** Deep clone that assigns fresh ids to every node */
export const cloneWithNewIds = (node: BuilderNode): BuilderNode => {
  const copy = clone(node);
  const assign = (n: BuilderNode) => {
    n.id = createId();
    n.children?.forEach(assign);
  };
  assign(copy);
  return copy;
};

/** Which node types can be placed directly inside the given parent type (null = form root) */
export const canContain = (parentType: NodeType | null, childType: NodeType): boolean => {
  if (parentType === 'tabs' || parentType === 'stepper') {
    return childType === 'category';
  }
  if (childType === 'category') {
    return false;
  }
  if (parentType === 'array') {
    return childType !== 'tabs' && childType !== 'stepper';
  }
  if (parentType === null) {
    return true;
  }
  return ['vertical', 'horizontal', 'group', 'card', 'category'].includes(parentType);
};

/** Replace a rule scope reference (used when renaming a property) */
export const renameScopeInRules = (nodes: BuilderNode[], oldScope: string, newScope: string) => {
  const replace = (value: any): any => {
    if (Array.isArray(value)) {
      return value.map(replace);
    }
    if (value && typeof value === 'object') {
      const result: Record<string, any> = {};
      Object.keys(value).forEach(key => {
        result[key] = key === 'scope' && value[key] === oldScope ? newScope : replace(value[key]);
      });
      return result;
    }
    return value;
  };
  walk(nodes, node => {
    if (node.ui?.rule) {
      node.ui.rule = replace(node.ui.rule);
    }
  });
};
