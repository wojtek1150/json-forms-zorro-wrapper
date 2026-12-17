import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { BuilderStore } from '../core/builder-store.service';
import { BuilderNode } from '../core/model';

interface Choice {
  value: string;
  label: string;
}

/** Edits enum / oneOf of a property (or of its items for array based controls) */
@Component({
  selector: 'fb-choices-editor',
  imports: [FormsModule, NzButtonModule, NzIconModule, NzInputModule, NzSwitchModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (complex()) {
      <div class="fb-muted">This list contains objects - edit it in the JSON tab (use <code>labelKey</code> option to pick the label).</div>
    } @else {
      @if (allowLabels()) {
        <label class="fb-switch">
          <span>Separate labels and values (oneOf)</span>
          <nz-switch nzSize="small" data-test="use-labels" [ngModel]="useLabels()" (ngModelChange)="save(choices(), $event)" />
        </label>
      }
      @if (!bulk()) {
        <div class="list">
          @for (choice of choices(); track $index; let i = $index; let first = $first; let last = $last) {
            <div class="row">
              <input
                nz-input
                nzSize="small"
                placeholder="value"
                data-test="choice-value"
                [ngModel]="choice.value"
                (ngModelChange)="update(i, 'value', $event)"
              />
              @if (useLabels()) {
                <input nz-input nzSize="small" placeholder="label" [ngModel]="choice.label" (ngModelChange)="update(i, 'label', $event)" />
              }
              <button nz-button nzSize="small" nzType="text" [disabled]="first" (click)="move(i, -1)"><nz-icon nzType="arrow-up" /></button>
              <button nz-button nzSize="small" nzType="text" [disabled]="last" (click)="move(i, 1)"><nz-icon nzType="arrow-down" /></button>
              <button nz-button nzSize="small" nzType="text" nzDanger (click)="removeAt(i)"><nz-icon nzType="close" /></button>
            </div>
          }
        </div>
        <div class="fb-actions">
          <button nz-button nzSize="small" nzType="dashed" data-test="add-choice" (click)="add()"><nz-icon nzType="plus" /> Add option</button>
          <button nz-button nzSize="small" nzType="link" (click)="openBulk()">Bulk edit</button>
        </div>
      } @else {
        <textarea nz-input class="fb-code" [nzAutosize]="{ minRows: 5, maxRows: 14 }" [(ngModel)]="bulkText"></textarea>
        <div class="fb-help">One option per line. Use <code>value|Label</code> to set a different label.</div>
        <div class="fb-actions">
          <button nz-button nzSize="small" nzType="primary" (click)="applyBulk()">Apply</button>
          <button nz-button nzSize="small" (click)="bulk.set(false)">Cancel</button>
        </div>
      }
      @if (!allowLabels()) {
        <div class="fb-help">This renderer supports plain values only (enum).</div>
      }
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .list {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .row {
        display: flex;
        gap: 4px;
        align-items: center;
      }
      .row input {
        flex: 1;
        min-width: 0;
      }
    `,
  ],
})
export class ChoicesEditorComponent {
  readonly store = inject(BuilderStore);
  readonly node = input.required<BuilderNode>();
  readonly bulk = signal(false);
  bulkText = '';

  /** schema object holding enum/oneOf */
  private readonly target = computed(() => {
    const schema = this.node().schema || {};
    return schema['type'] === 'array' ? schema['items'] || {} : schema;
  });

  readonly allowLabels = computed(() => this.node().type !== 'radio');
  readonly useLabels = computed(() => Array.isArray(this.target()['oneOf']));
  readonly complex = computed(() => (this.target()['enum'] || []).some(value => value && typeof value === 'object'));

  readonly choices = computed<Choice[]>(() => {
    const target = this.target();
    if (Array.isArray(target['oneOf'])) {
      return target['oneOf'].map(option => ({ value: String(option.const ?? ''), label: option.title ?? String(option.const ?? '') }));
    }
    return (target['enum'] || []).map(value => ({ value: String(value), label: String(value) }));
  });

  update(index: number, key: keyof Choice, value: string): void {
    const choices = this.choices().map(c => ({ ...c }));
    const wasSame = choices[index].label === choices[index].value;
    choices[index][key] = value;
    if (key === 'value' && wasSame) {
      choices[index].label = value;
    }
    this.save(choices, this.useLabels(), `choice.${index}.${key}`);
  }

  add(): void {
    const n = this.choices().length + 1;
    this.save([...this.choices(), { value: `Option ${n}`, label: `Option ${n}` }], this.useLabels());
  }

  removeAt(index: number): void {
    this.save(
      this.choices().filter((_, i) => i !== index),
      this.useLabels(),
    );
  }

  move(index: number, delta: number): void {
    const choices = [...this.choices()];
    const [item] = choices.splice(index, 1);
    choices.splice(index + delta, 0, item);
    this.save(choices, this.useLabels());
  }

  openBulk(): void {
    this.bulkText = this.choices()
      .map(c => (this.useLabels() && c.label !== c.value ? `${c.value}|${c.label}` : c.value))
      .join('\n');
    this.bulk.set(true);
  }

  applyBulk(): void {
    const choices = this.bulkText
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean)
      .map(line => {
        const [value, ...rest] = line.split('|');
        const label = rest.join('|').trim();
        return { value: value.trim(), label: label || value.trim() };
      });
    const needsLabels = this.allowLabels() && choices.some(c => c.label !== c.value);
    this.save(choices, needsLabels || this.useLabels());
    this.bulk.set(false);
  }

  save(choices: Choice[], useLabels: boolean, coalesceKey?: string): void {
    const isNumeric = ['number', 'integer'].includes(this.target()['type']);
    const cast = (value: string) => (isNumeric && value !== '' && !isNaN(Number(value)) ? Number(value) : value);
    this.store.updateNode(
      this.node().id,
      node => {
        node.schema ??= {};
        const target = node.schema['type'] === 'array' ? (node.schema['items'] ??= { type: 'string' }) : node.schema;
        delete target['enum'];
        delete target['oneOf'];
        if (useLabels && this.allowLabels()) {
          target['oneOf'] = choices.map(c => ({ const: cast(c.value), title: c.label }));
        } else {
          target['enum'] = choices.map(c => cast(c.value));
        }
      },
      coalesceKey,
    );
  }
}
