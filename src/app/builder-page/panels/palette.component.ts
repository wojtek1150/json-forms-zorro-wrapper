import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { BuilderStore } from '../core/builder-store.service';
import { PALETTE, PALETTE_GROUPS } from '../core/palette';
import { PaletteItem } from '../core/model';

@Component({
  selector: 'fb-palette',
  imports: [FormsModule, NzIconModule, NzInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="search">
      <nz-input-group [nzPrefix]="searchIcon" nzSize="small">
        <input nz-input placeholder="Search elements" [ngModel]="query()" (ngModelChange)="query.set($event)" data-test="palette-search" />
      </nz-input-group>
      <ng-template #searchIcon><nz-icon nzType="search" /></ng-template>
    </div>
    <p class="hint">Drag to the canvas or click to add</p>
    @for (group of groups(); track group.name) {
      <h4>{{ group.name }}</h4>
      <div class="grid">
        @for (item of group.items; track item.type) {
          <button
            type="button"
            class="item"
            draggable="true"
            [attr.data-palette]="item.type"
            [title]="item.hint"
            (dragstart)="onDragStart($event, item)"
            (dragend)="onDragEnd()"
            (click)="store.addSmart(item.type)"
          >
            <nz-icon [nzType]="item.icon" nzTheme="outline" />
            <span>{{ item.label }}</span>
          </button>
        }
      </div>
    } @empty {
      <p class="hint">Nothing found</p>
    }
  `,
  styles: [
    `
      :host {
        display: block;
        padding: 12px;
      }
      .search {
        margin-bottom: 4px;
      }
      .hint {
        color: #8c8c8c;
        font-size: 12px;
        margin: 4px 0 8px;
      }
      h4 {
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #8c8c8c;
        margin: 14px 0 6px;
      }
      .grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
      }
      .item {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px 8px;
        border: 1px solid #e5e7eb;
        border-radius: 6px;
        background: #fff;
        cursor: grab;
        font-size: 12px;
        text-align: left;
        color: #1f2937;
        transition:
          border-color 0.15s,
          box-shadow 0.15s;
        min-width: 0;
      }
      .item span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .item:hover {
        border-color: #1677ff;
        box-shadow: 0 1px 4px rgba(22, 119, 255, 0.15);
        color: #1677ff;
      }
      .item:active {
        cursor: grabbing;
      }
      .item nz-icon {
        font-size: 15px;
        color: #1677ff;
      }
    `,
  ],
})
export class PaletteComponent {
  readonly store = inject(BuilderStore);
  readonly query = signal('');

  readonly groups = computed(() => {
    const q = this.query().trim().toLowerCase();
    return PALETTE_GROUPS.map(name => ({
      name,
      items: PALETTE.filter(item => item.group === name && (!q || item.label.toLowerCase().includes(q) || item.hint.toLowerCase().includes(q))),
    })).filter(group => group.items.length);
  });

  onDragStart(event: DragEvent, item: PaletteItem): void {
    event.dataTransfer.effectAllowed = 'copy';
    event.dataTransfer.setData('text/plain', `palette:${item.type}`);
    this.store.dragging.set({ kind: 'palette', type: item.type });
  }

  onDragEnd(): void {
    this.store.dragging.set(null);
    this.store.dropTarget.set(null);
  }
}
