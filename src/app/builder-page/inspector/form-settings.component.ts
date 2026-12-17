import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { BuilderStore } from '../core/builder-store.service';
import { referencedFunctionKeys } from '../core/generator';
import { JsonFieldComponent } from './json-field.component';

const FLAGS: { key: string; label: string; help: string }[] = [
  { key: 'showRequiredAsterisk', label: 'Show required asterisk', help: 'Marks required fields with *' },
  { key: 'hideColon', label: 'Hide colon after labels', help: '' },
  { key: 'trim', label: 'Trim controls width (trim)', help: '' },
  { key: 'restrict', label: 'Restrict input to schema (restrict)', help: '' },
];

@Component({
  selector: 'fb-form-settings',
  imports: [FormsModule, NzInputModule, NzSwitchModule, NzIconModule, JsonFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let s = store.settings();
    <div class="fb-section">Form</div>
    <div class="fb-field">
      <label>Title</label>
      <input
        nz-input
        data-test="form-title"
        placeholder="Rendered as heading of the root layout"
        [ngModel]="s.label ?? ''"
        (ngModelChange)="setRoot('label', $event)"
      />
    </div>
    <div class="fb-field">
      <label>Description</label>
      <textarea
        nz-input
        [nzAutosize]="{ minRows: 2, maxRows: 6 }"
        [ngModel]="s.description ?? ''"
        (ngModelChange)="setRoot('description', $event)"
      ></textarea>
    </div>
    <label class="fb-switch">
      <span>Description as HTML</span>
      <nz-switch nzSize="small" [ngModel]="!!s.rootOptions['html']" (ngModelChange)="setRootOption('html', $event || undefined)" />
    </label>
    <div class="fb-row">
      <div class="fb-field">
        <label>Submit button</label>
        <input
          nz-input
          data-test="submit-label"
          placeholder="no button"
          [ngModel]="s.rootOptions['submitLabel'] ?? ''"
          (ngModelChange)="setRootOption('submitLabel', $event)"
        />
      </div>
      <div class="fb-field">
        <label>Cancel button</label>
        <input
          nz-input
          placeholder="no button"
          [ngModel]="s.rootOptions['cancelLabel'] ?? ''"
          (ngModelChange)="setRootOption('cancelLabel', $event)"
        />
      </div>
    </div>

    <div class="fb-section">Config</div>
    @for (flag of flags; track flag.key) {
      <label class="fb-switch">
        <span>{{ flag.label }}</span>
        <nz-switch nzSize="small" [ngModel]="!!s.config[flag.key]" (ngModelChange)="setConfig(flag.key, $event || undefined)" />
      </label>
    }
    <div class="fb-field">
      <label>Whole config (JSON)</label>
      <fb-json-field testId="config-json" [value]="s.config" [minRows]="4" [maxRows]="20" (valueChange)="applyConfig($event)" />
      <div class="fb-help">
        Dictionaries: <code>selectExternalDictionary</code>, <code>multiselectExternalDictionary</code>, <code>mentionDictionary</code>, warnings:
        <code>fieldsWithWarningHint</code>.
      </div>
    </div>
    @if (functions().disabledDateFn.length || functions().disabledTimeFn.length) {
      <div class="fb-field">
        <label><nz-icon nzType="api" /> Functions referenced by controls</label>
        @for (key of functions().disabledDateFn; track key) {
          <div>
            <code>config.disabledDateFn.{{ key }}</code>
          </div>
        }
        @for (key of functions().disabledTimeFn; track key) {
          <div>
            <code>config.disabledTimeFn.{{ key }}</code>
          </div>
        }
        <div class="fb-help">
          Functions cannot live in JSON - implement them in your component (stubs are in the Angular export). Preview uses no-op functions.
        </div>
      </div>
    }

    <div class="fb-section">Schema</div>
    <div class="fb-field">
      <label>Root schema keywords</label>
      <fb-json-field
        testId="schema-extras"
        [value]="s.schemaExtras"
        placeholder='{ "title": "My form", "additionalProperties": false }'
        (valueChange)="applyExtras($event)"
      />
      <div class="fb-help">Merged into the generated root schema (title, description, $schema, definitions, additionalProperties...).</div>
    </div>
    <div class="fb-field">
      <label>Properties without control</label>
      <fb-json-field [value]="s.extraProperties" placeholder='{ "id": { "type": "string" } }' (valueChange)="applyExtraProperties($event)" />
      <div class="fb-help">Kept in the schema (e.g. hidden ids) but not rendered. Filled automatically on import.</div>
    </div>

    <div class="fb-section">Statistics</div>
    <p class="fb-muted">{{ store.stats().controls }} controls · {{ store.stats().layouts }} layouts · {{ propertyCount() }} schema properties</p>
  `,
  styles: [':host { display: block; }'],
})
export class FormSettingsComponent {
  readonly store = inject(BuilderStore);
  private readonly message = inject(NzMessageService);
  readonly flags = FLAGS;

  readonly functions = computed(() => referencedFunctionKeys(this.store.nodes()));
  readonly propertyCount = computed(() => Object.keys(this.store.schema()['properties'] || {}).length);

  setRoot(key: 'label' | 'description', value: string): void {
    this.store.updateSettings(settings => (settings[key] = value || undefined), key);
  }

  setRootOption(key: string, value: any): void {
    this.store.updateSettings(settings => {
      settings.rootOptions = { ...settings.rootOptions };
      if (value === undefined || value === '') {
        delete settings.rootOptions[key];
      } else {
        settings.rootOptions[key] = value;
      }
    }, `root.${key}`);
  }

  setConfig(key: string, value: any): void {
    this.store.updateSettings(settings => {
      if (value === undefined) {
        delete settings.config[key];
      } else {
        settings.config[key] = value;
      }
    });
  }

  applyConfig(value: any): void {
    if (value && (typeof value !== 'object' || Array.isArray(value))) {
      this.message.error('Config must be an object');
      return;
    }
    this.store.updateSettings(settings => (settings.config = value || {}));
    this.message.success('Config applied');
  }

  applyExtras(value: any): void {
    if (value && (typeof value !== 'object' || Array.isArray(value))) {
      this.message.error('Schema keywords must be an object');
      return;
    }
    const { type, properties, required, ...rest } = value || {};
    this.store.updateSettings(settings => (settings.schemaExtras = rest));
  }

  applyExtraProperties(value: any): void {
    if (value && (typeof value !== 'object' || Array.isArray(value))) {
      this.message.error('Properties must be an object');
      return;
    }
    this.store.updateSettings(settings => {
      settings.extraProperties = value || {};
      settings.extraRequired = (settings.extraRequired || []).filter(key => settings.extraProperties[key]);
    });
  }
}
