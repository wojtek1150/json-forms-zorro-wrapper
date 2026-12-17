import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgTemplateOutlet } from '@angular/common';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { BuilderStore } from '../core/builder-store.service';
import { BuilderNode } from '../core/model';
import { ChoicesEditorComponent } from './choices-editor.component';
import { JsonFieldComponent } from './json-field.component';

const CHOICE_TYPES = ['select', 'radio', 'radioButton', 'multiselect', 'checkboxGroup'];
const DATE_FORMATS = ['yyyy-MM-dd', 'dd.MM.yyyy', 'dd/MM/yyyy', 'MM/dd/yyyy', 'yyyy-MM-dd HH:mm', 'dd.MM.yyyy HH:mm'];
const SAVE_FORMATS = ['', 'yyyy-MM-dd', "yyyy-MM-dd'T'HH:mm:ss", "yyyy-MM-dd'T'HH:mm:ssXXX", 'dd.MM.yyyy', 'T'];

@Component({
  selector: 'fb-options-section',
  imports: [
    FormsModule,
    NgTemplateOutlet,
    NzButtonModule,
    NzIconModule,
    NzInputModule,
    NzInputNumberModule,
    NzSelectModule,
    NzSwitchModule,
    ChoicesEditorComponent,
    JsonFieldComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './options-section.component.html',
  styles: [':host { display: block; }'],
})
export class OptionsSectionComponent {
  readonly store = inject(BuilderStore);
  readonly node = input.required<BuilderNode>();

  readonly dateFormats = DATE_FORMATS;
  readonly saveFormats = SAVE_FORMATS;

  readonly o = computed(() => this.node().ui.options || {});
  readonly isChoice = computed(() => CHOICE_TYPES.includes(this.node().type));
  readonly dictionaryKeys = computed(() => {
    const config = this.store.settings().config || {};
    const source = this.node().type === 'multiselect' ? config['multiselectExternalDictionary'] : config['selectExternalDictionary'];
    return Object.keys(source || {});
  });
  readonly mentionKeys = computed(() => Object.keys(this.store.settings().config?.['mentionDictionary'] || {}));
  readonly fieldScopes = computed(() => this.store.fieldsForRules(this.node().id).map(f => f.name));
  readonly countries = computed<{ country: string; iso: string }[]>(() => this.o()['countriesList'] || []);
  readonly hasNoOptions = computed(() => {
    const type = this.node().type;
    return ['text', 'email', 'number', 'integer', 'checkbox', 'toggle', 'slider', 'category'].includes(type);
  });

  set(key: string, value: any): void {
    this.store.setOption(this.node().id, key, value);
  }

  setNumber(key: string, value: any): void {
    this.set(key, value === null || value === undefined || value === '' ? undefined : value);
  }

  setCountry(index: number, key: 'country' | 'iso', value: string): void {
    const list = this.countries().map(c => ({ ...c }));
    list[index][key] = value;
    this.store.updateNode(this.node().id, node => (node.ui.options = { ...node.ui.options, countriesList: list }), `country.${index}.${key}`);
  }

  addCountry(): void {
    this.set('countriesList', [...this.countries(), { country: 'New country', iso: 'XX' }]);
  }

  removeCountry(index: number): void {
    this.set(
      'countriesList',
      this.countries().filter((_, i) => i !== index),
    );
  }

  /** dictionary key used by select / multiselect - creates an empty dictionary entry in config when missing */
  setDictionary(key: string): void {
    const type = this.node().type;
    const configKey = type === 'multiselect' ? 'multiselectExternalDictionary' : 'selectExternalDictionary';
    this.set('dictionaryKey', key || undefined);
    if (key && !this.store.settings().config?.[configKey]?.[key]) {
      this.store.updateSettings(settings => {
        settings.config[configKey] = {
          ...(settings.config[configKey] || {}),
          [key]: [
            { label: 'First', value: 'first' },
            { label: 'Second', value: 'second' },
          ],
        };
      });
    }
  }

  setMentionKey(key: string): void {
    this.set('mentionKey', key || undefined);
    if (key && !this.store.settings().config?.['mentionDictionary']?.[key]) {
      this.store.updateSettings(settings => {
        settings.config['mentionDictionary'] = {
          ...(settings.config['mentionDictionary'] || {}),
          [key]: [{ name: 'John Doe', email: 'john.doe@example.com' }],
        };
      });
    }
  }

  setStepperOption(key: string, value: any): void {
    this.set(key, value === '' ? undefined : value);
  }
}
