import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input } from '@angular/core';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { BuilderStore } from '../core/builder-store.service';
import { BuilderNode, isContainerType, isControlType } from '../core/model';
import { typeIcon, typeLabel } from '../core/palette';
import { ControlMockComponent } from './control-mock.component';

/**
 * Recursive drop zone rendering a list of nodes (root, layout children, array item, tab content).
 * Uses native HTML5 drag & drop so nested containers work naturally (innermost zone wins).
 */
@Component({
  selector: 'fb-node-list',
  imports: [NzIconModule, NzTooltipModule, ControlMockComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './node-list.component.html',
  styleUrl: './node-list.component.scss',
  host: {
    '[class.horizontal]': 'horizontal()',
    '[class.root]': '!parent()',
  },
})
export class NodeListComponent {
  readonly store = inject(BuilderStore);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly parent = input<BuilderNode | null>(null);
  readonly items = input.required<BuilderNode[]>();
  readonly horizontal = input(false);

  readonly parentId = computed(() => this.parent()?.id ?? null);

  readonly indicatorIndex = computed(() => {
    const target = this.store.dropTarget();
    return target && target.parentId === this.parentId() ? target.index : -1;
  });

  readonly isDragging = computed(() => !!this.store.dragging());

  readonly acceptsDrag = computed(() => {
    const payload = this.store.dragging();
    return !!payload && this.store.canDrop(payload, this.parentId());
  });

  readonly emptyText = computed(() => {
    const parent = this.parent();
    if (!parent) {
      return 'Drag elements from the left panel and drop them here';
    }
    if (parent.type === 'tabs' || parent.type === 'stepper') {
      return 'Drop a "Tab / Step" element here';
    }
    if (parent.type === 'array') {
      return 'Drop controls that build a single list item';
    }
    return 'Drop elements here';
  });

  readonly isControl = isControlType;
  readonly isContainer = isContainerType;
  readonly typeIcon = typeIcon;
  readonly typeLabel = typeLabel;

  title(node: BuilderNode): string {
    if (isControlType(node.type)) {
      return node.ui?.label === '' ? `(hidden label)` : node.ui?.label || node.name;
    }
    return node.ui?.label || typeLabel(node.type);
  }

  hasRule(node: BuilderNode): boolean {
    return !!node.ui?.rule;
  }

  ruleText(node: BuilderNode): string {
    const rule = node.ui?.rule;
    return rule ? `Rule: ${rule.effect}` : '';
  }

  // ==================== DRAG ====================

  onDragStart(event: DragEvent, node: BuilderNode): void {
    event.stopPropagation();
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', `node:${node.id}`);
    // delay so the browser takes the drag image before styles change
    setTimeout(() => this.store.dragging.set({ kind: 'node', id: node.id, type: node.type }));
  }

  onDragEnd(event: DragEvent): void {
    event.stopPropagation();
    this.store.dragging.set(null);
    this.store.dropTarget.set(null);
  }

  onDragOver(event: DragEvent): void {
    const payload = this.store.dragging();
    if (!payload || !this.store.canDrop(payload, this.parentId())) {
      // let a parent zone handle it
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = payload.kind === 'palette' ? 'copy' : 'move';
    const index = this.computeIndex(event);
    const current = this.store.dropTarget();
    if (!current || current.parentId !== this.parentId() || current.index !== index) {
      this.store.dropTarget.set({ parentId: this.parentId(), index });
    }
  }

  onDrop(event: DragEvent): void {
    const payload = this.store.dragging();
    if (!payload || !this.store.canDrop(payload, this.parentId())) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const index = this.computeIndex(event);
    if (payload.kind === 'palette') {
      this.store.add(payload.type, this.parentId(), index);
    } else {
      this.store.move(payload.id, this.parentId(), index);
      this.store.select(payload.id);
    }
    this.store.dragging.set(null);
    this.store.dropTarget.set(null);
  }

  private computeIndex(event: DragEvent): number {
    const zone = this.el.nativeElement.querySelector(':scope > .zone');
    const children = zone ? Array.from(zone.querySelectorAll(':scope > .node')) : [];
    for (let i = 0; i < children.length; i++) {
      const rect = children[i].getBoundingClientRect();
      const before = this.horizontal() ? event.clientX < rect.left + rect.width / 2 : event.clientY < rect.top + rect.height / 2;
      if (before) {
        return i;
      }
    }
    return children.length;
  }

  // ==================== ACTIONS ====================

  select(event: Event, node: BuilderNode): void {
    event.stopPropagation();
    this.store.select(node.id);
  }

  action(event: Event, fn: () => void): void {
    event.stopPropagation();
    fn();
  }
}
