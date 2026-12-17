import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { BuilderStore } from '../core/builder-store.service';
import { BuilderNode, isControlType } from '../core/model';
import { PALETTE } from '../core/palette';
import { toPropertyName } from '../core/tree';

const PLACEHOLDER_TYPES = [
  'text',
  'email',
  'password',
  'textarea',
  'number',
  'integer',
  'date',
  'datetime',
  'select',
  'multiselect',
  'wysiwyg',
  'mention',
  'countryIso',
  'googlePlaces',
];

@Component({
  selector: 'fb-general-section',
  imports: [FormsModule, NzInputModule, NzSelectModule, NzSwitchModule, NzButtonModule, NzIconModule, NzTooltipModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let n = node();
    @if (isControl()) {
      <div class="fb-field">
        <label>Control type</label>
        <nz-select class="fb-full" [ngModel]="n.type" (ngModelChange)="store.changeType(n.id, $event)" [nzDisabled]="n.type === 'array'" nzShowSearch>
          @for (item of controlTypes; track item.type) {
            <nz-option [nzValue]="item.type" [nzLabel]="item.label" [nzDisabled]="item.type === 'array'" />
          }
        </nz-select>
        <div class="fb-help">Changing the type keeps name, label, rule and options list.</div>
      </div>

      <div class="fb-field">
        <label>Label</label>
        <input
          nz-input
          data-test="label"
          [ngModel]="n.ui.label ?? ''"
          (ngModelChange)="store.setUi(n.id, 'label', $event)"
          [disabled]="n.ui.label === ''"
        />
        <label class="fb-switch inline">
          <span class="fb-muted">Hide label</span>
          <nz-switch nzSize="small" [ngModel]="n.ui.label === ''" (ngModelChange)="store.setUi(n.id, 'label', $event ? '' : n.name)" />
        </label>
      </div>

      <div class="fb-field">
        <label>Property name (data key)</label>
        <nz-input-group nzSearch [nzAddOnAfter]="fromLabel">
          <input
            nz-input
            data-test="name"
            [ngModel]="nameDraft()"
            (ngModelChange)="nameDraft.set($event); nameError = null"
            (blur)="applyName()"
            (keyup.enter)="applyName()"
          />
        </nz-input-group>
        <ng-template #fromLabel>
          <button nz-button nz-tooltip nzTooltipTitle="Generate from label" data-test="name-from-label" (click)="nameFromLabel()">
            <nz-icon nzType="thunderbolt" />
          </button>
        </ng-template>
        @if (nameError) {
          <div class="fb-error">{{ nameError }}</div>
        } @else {
          <div class="fb-help">
            Scope: <code>#/properties/{{ n.name }}</code>
          </div>
        }
      </div>

      @if (hasPlaceholder()) {
        <div class="fb-field">
          <label>Placeholder</label>
          <input nz-input [ngModel]="n.ui.placeholder ?? ''" (ngModelChange)="store.setUi(n.id, 'placeholder', $event || undefined)" />
        </div>
      }

      <div class="fb-field">
        <label>Description</label>
        <textarea
          nz-input
          [nzAutosize]="{ minRows: 2, maxRows: 6 }"
          [ngModel]="n.ui.description ?? ''"
          (ngModelChange)="store.setUi(n.id, 'description', $event || undefined)"
        ></textarea>
      </div>
      <label class="fb-switch">
        <span>Description as HTML</span>
        <nz-switch nzSize="small" [ngModel]="!!n.ui.options?.html" (ngModelChange)="store.setOption(n.id, 'html', $event || undefined)" />
      </label>

      <div class="fb-field">
        <label>Label icon <nz-icon [nzType]="n.ui.labelIcon || 'question'" /></label>
        <input
          nz-input
          placeholder="e.g. user, mail, phone"
          [ngModel]="n.ui.labelIcon ?? ''"
          (ngModelChange)="store.setUi(n.id, 'labelIcon', $event || undefined)"
        />
        <div class="fb-help">Any ng-zorro (Ant Design) outline icon name.</div>
      </div>

      <div class="fb-section">Behaviour</div>
      <label class="fb-switch">
        <span>Required</span>
        <nz-switch data-test="required" [ngModel]="!!n.required" (ngModelChange)="setRequired($event)" />
      </label>
      <label class="fb-switch">
        <span>Read only</span>
        <nz-switch [ngModel]="!!n.ui.options?.readonly" (ngModelChange)="store.setOption(n.id, 'readonly', $event || undefined)" />
      </label>
      <label class="fb-switch">
        <span>Show validation status icon</span>
        <nz-switch
          [ngModel]="!!n.ui.options?.showValidationStatus"
          (ngModelChange)="store.setOption(n.id, 'showValidationStatus', $event || undefined)"
        />
      </label>
    } @else {
      <div class="fb-field">
        <label>{{ n.type === 'category' ? 'Tab / step label' : 'Title' }}</label>
        <input nz-input data-test="label" [ngModel]="n.ui.label ?? ''" (ngModelChange)="store.setUi(n.id, 'label', $event || undefined)" />
        @if (n.type === 'vertical' || n.type === 'horizontal') {
          <div class="fb-help">Optional - rendered as a heading above the layout.</div>
        }
      </div>
      @if (n.type !== 'tabs' && n.type !== 'stepper') {
        <div class="fb-field">
          <label>Description</label>
          <textarea
            nz-input
            [nzAutosize]="{ minRows: 2, maxRows: 6 }"
            [ngModel]="n.ui.description ?? ''"
            (ngModelChange)="store.setUi(n.id, 'description', $event || undefined)"
          ></textarea>
        </div>
        <label class="fb-switch">
          <span>Description as HTML</span>
          <nz-switch nzSize="small" [ngModel]="!!n.ui.options?.html" (ngModelChange)="store.setOption(n.id, 'html', $event || undefined)" />
        </label>
      }
      @if (['vertical', 'horizontal', 'group'].includes(n.type)) {
        <div class="fb-section">Buttons</div>
        <div class="fb-row">
          <div class="fb-field">
            <label>Submit label</label>
            <input
              nz-input
              placeholder="no button"
              [ngModel]="n.ui.options?.submitLabel ?? ''"
              (ngModelChange)="store.setOption(n.id, 'submitLabel', $event)"
            />
          </div>
          <div class="fb-field">
            <label>Cancel label</label>
            <input
              nz-input
              placeholder="no button"
              [ngModel]="n.ui.options?.cancelLabel ?? ''"
              (ngModelChange)="store.setOption(n.id, 'cancelLabel', $event)"
            />
          </div>
        </div>
        <div class="fb-help">Buttons emit <code>submitted</code> / <code>canceled</code> events of &lt;jsonforms&gt;.</div>
      }
    }

    <div class="fb-section">Styling</div>
    <div class="fb-field">
      <label>CSS classes</label>
      <nz-select
        class="fb-full"
        nzMode="tags"
        nzPlaceHolder="additionalClasses"
        [ngModel]="n.ui.additionalClasses || []"
        (ngModelChange)="store.setUi(n.id, 'additionalClasses', $event?.length ? $event : undefined)"
      />
    </div>

    @if (isControl()) {
      <div class="fb-section">Message box</div>
      <label class="fb-switch">
        <span>Show message box under the control</span>
        <nz-switch [ngModel]="!!n.ui.messageBox" (ngModelChange)="toggleMessageBox($event)" />
      </label>
      @if (n.ui.messageBox; as box) {
        <div class="fb-row">
          <div class="fb-field">
            <label>Type</label>
            <nz-select class="fb-full" [ngModel]="box.type || 'info'" (ngModelChange)="setMessageBox('type', $event)">
              @for (type of ['info', 'success', 'warning', 'error']; track type) {
                <nz-option [nzValue]="type" [nzLabel]="type" />
              }
            </nz-select>
          </div>
          <div class="fb-field">
            <label>Title</label>
            <input nz-input [ngModel]="box.title ?? ''" (ngModelChange)="setMessageBox('title', $event || undefined)" />
          </div>
        </div>
        <div class="fb-field">
          <label>Content</label>
          <textarea
            nz-input
            [nzAutosize]="{ minRows: 2, maxRows: 5 }"
            [ngModel]="box.content ?? ''"
            (ngModelChange)="setMessageBox('content', $event)"
          ></textarea>
          <div class="fb-help">Displayed after the user changes the value.</div>
        </div>
      }
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .inline {
        margin: 6px 0 0;
        justify-content: flex-start;
      }
    `,
  ],
})
export class GeneralSectionComponent {
  readonly store = inject(BuilderStore);
  readonly node = input.required<BuilderNode>();

  readonly controlTypes = PALETTE.filter(item => isControlType(item.type));
  readonly isControl = computed(() => isControlType(this.node().type));
  readonly hasPlaceholder = computed(() => PLACEHOLDER_TYPES.includes(this.node().type));
  readonly nameDraft = linkedSignal(() => this.node().name ?? '');
  nameError: string | null = null;

  applyName(): void {
    const value = (this.nameDraft() || '').trim();
    if (!value) {
      this.nameError = 'Property name is required.';
      return;
    }
    this.nameError = this.store.rename(this.node().id, value);
  }

  nameFromLabel(): void {
    const candidate = toPropertyName(this.node().ui.label || '');
    if (candidate) {
      this.nameDraft.set(candidate);
      this.applyName();
    }
  }

  setRequired(required: boolean): void {
    this.store.updateNode(this.node().id, node => (node.required = required));
  }

  toggleMessageBox(enabled: boolean): void {
    this.store.setUi(this.node().id, 'messageBox', enabled ? { type: 'info', content: 'Message content' } : undefined);
  }

  setMessageBox(key: string, value: any): void {
    const box = { ...(this.node().ui.messageBox || {}) };
    if (value === undefined) {
      delete box[key];
    } else {
      box[key] = value;
    }
    this.store.updateNode(this.node().id, node => (node.ui.messageBox = box), `messageBox.${key}`);
  }
}
