import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { BuilderStore } from '../core/builder-store.service';
import { BuilderNode } from '../core/model';

const TEXT_TYPES = ['text', 'email', 'password', 'textarea', 'wysiwyg', 'googlePlaces', 'countryIso'];
const FORMATS = ['', 'email', 'uri', 'hostname', 'ipv4', 'ipv6', 'uuid', 'date', 'time', 'date-time', 'regex'];

@Component({
  selector: 'fb-validation-section',
  imports: [FormsModule, NzInputModule, NzInputNumberModule, NzSelectModule, NzSwitchModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let n = node();
    @let s = n.schema || {};
    <label class="fb-switch">
      <span>Required</span>
      <nz-switch [ngModel]="!!n.required" (ngModelChange)="setRequired($event)" />
    </label>

    @if (kind() === 'string') {
      <div class="fb-section">Text</div>
      <div class="fb-row">
        <div class="fb-field">
          <label>Min length</label>
          <nz-input-number class="fb-full" [nzMin]="0" [ngModel]="s['minLength']" (ngModelChange)="set('minLength', $event)" />
        </div>
        <div class="fb-field">
          <label>Max length</label>
          <nz-input-number class="fb-full" [nzMin]="0" [ngModel]="s['maxLength']" (ngModelChange)="set('maxLength', $event)" />
        </div>
      </div>
      <div class="fb-field">
        <label>Pattern (regex)</label>
        <input nz-input class="fb-code" placeholder="^[A-Z]{2}[0-9]+$" [ngModel]="s['pattern'] ?? ''" (ngModelChange)="set('pattern', $event)" />
      </div>
      @if (isTextLike()) {
        <div class="fb-field">
          <label>Format</label>
          <nz-select class="fb-full" [ngModel]="s['format'] ?? ''" (ngModelChange)="set('format', $event)">
            @for (format of formats; track format) {
              <nz-option [nzValue]="format" [nzLabel]="format || '(none)'" />
            }
          </nz-select>
          <div class="fb-help">Validated by AJV (ajv-formats).</div>
        </div>
      }
    }

    @if (kind() === 'number') {
      <div class="fb-section">Number</div>
      <div class="fb-row">
        <div class="fb-field">
          <label>Minimum</label>
          <nz-input-number class="fb-full" [ngModel]="s['minimum']" (ngModelChange)="set('minimum', $event)" />
        </div>
        <div class="fb-field">
          <label>Maximum</label>
          <nz-input-number class="fb-full" [ngModel]="s['maximum']" (ngModelChange)="set('maximum', $event)" />
        </div>
      </div>
      <div class="fb-row">
        <div class="fb-field">
          <label>Exclusive min</label>
          <nz-input-number class="fb-full" [ngModel]="s['exclusiveMinimum']" (ngModelChange)="set('exclusiveMinimum', $event)" />
        </div>
        <div class="fb-field">
          <label>Exclusive max</label>
          <nz-input-number class="fb-full" [ngModel]="s['exclusiveMaximum']" (ngModelChange)="set('exclusiveMaximum', $event)" />
        </div>
      </div>
      <div class="fb-field">
        <label>Step (multipleOf)</label>
        <nz-input-number class="fb-full" [nzMin]="0" [ngModel]="s['multipleOf']" (ngModelChange)="set('multipleOf', $event || undefined)" />
      </div>
      @if (n.type === 'slider') {
        <div class="fb-help">Slider requires both minimum and maximum.</div>
      }
    }

    @if (kind() === 'array') {
      <div class="fb-section">List</div>
      <div class="fb-row">
        <div class="fb-field">
          <label>Min items</label>
          <nz-input-number class="fb-full" [nzMin]="0" [ngModel]="s['minItems']" (ngModelChange)="set('minItems', $event)" />
        </div>
        <div class="fb-field">
          <label>Max items</label>
          <nz-input-number class="fb-full" [nzMin]="0" [ngModel]="s['maxItems']" (ngModelChange)="set('maxItems', $event)" />
        </div>
      </div>
    }

    <div class="fb-section">Default value</div>
    @switch (kind()) {
      @case ('boolean') {
        <nz-select class="fb-full" [ngModel]="defaultAsText()" (ngModelChange)="set('default', $event === '' ? undefined : $event === 'true')">
          <nz-option nzValue="" nzLabel="(none)" />
          <nz-option nzValue="true" nzLabel="true" />
          <nz-option nzValue="false" nzLabel="false" />
        </nz-select>
      }
      @case ('number') {
        <nz-input-number class="fb-full" [ngModel]="s['default']" (ngModelChange)="set('default', $event)" />
      }
      @case ('string') {
        @if (choiceValues().length) {
          <nz-select class="fb-full" nzAllowClear [ngModel]="s['default']" (ngModelChange)="set('default', $event ?? undefined)">
            @for (value of choiceValues(); track $index) {
              <nz-option [nzValue]="value" [nzLabel]="'' + value" />
            }
          </nz-select>
        } @else {
          <input nz-input [ngModel]="s['default'] ?? ''" (ngModelChange)="set('default', $event)" />
        }
      }
      @default {
        <div class="fb-muted">Edit the default of lists in the JSON tab.</div>
      }
    }
    <div class="fb-help">JSON schema "default" - applied by your AJV instance (useDefaults) or used as initial data.</div>

    <div class="fb-section">Error message</div>
    <div class="fb-field">
      <input nz-input placeholder="Custom message for any validation error" [ngModel]="errorText()" (ngModelChange)="set('errorMessage', $event)" />
      <div class="fb-help">Saved as <code>errorMessage</code> in the property schema - replaces AJV messages.</div>
    </div>
  `,
  styles: [':host { display: block; }'],
})
export class ValidationSectionComponent {
  readonly store = inject(BuilderStore);
  readonly node = input.required<BuilderNode>();
  readonly formats = FORMATS;

  readonly kind = computed(() => {
    const type = this.node().schema?.['type'];
    switch (type) {
      case 'number':
      case 'integer':
        return 'number';
      case 'boolean':
        return 'boolean';
      case 'array':
        return 'array';
      case 'string':
        return 'string';
      default:
        return 'other';
    }
  });

  readonly isTextLike = computed(() => TEXT_TYPES.includes(this.node().type));

  readonly choiceValues = computed(() => {
    const schema = this.node().schema || {};
    if (Array.isArray(schema['enum'])) {
      return schema['enum'].filter(v => typeof v !== 'object');
    }
    if (Array.isArray(schema['oneOf'])) {
      return schema['oneOf'].map(o => o.const);
    }
    return [];
  });

  readonly defaultAsText = computed(() => {
    const value = this.node().schema?.['default'];
    return value === undefined ? '' : String(value);
  });

  readonly errorText = computed(() => {
    const value = this.node().schema?.['errorMessage'];
    return typeof value === 'string' ? value : '';
  });

  set(key: string, value: any): void {
    this.store.setSchema(this.node().id, key, value);
  }

  setRequired(required: boolean): void {
    this.store.updateNode(this.node().id, node => (node.required = required));
  }
}
