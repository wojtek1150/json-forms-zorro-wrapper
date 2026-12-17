import { Component } from '@angular/core';
import {
  JsonFormsRendererRegistryEntry,
  JsonFormsZorroModule,
  JsonSchema,
  ngZorroRenderers,
  UISchemaElement,
} from '@wojtek1150/jsonforms-zorro-wrapper';
import schema from '../demo-page/schema.json';
import uischema from '../demo-page/uischema.json';
import { array } from './schemas/array';
import { groupButton } from './schemas/group-button';
import { listDetails } from './schemas/list-details';
import { itemArray } from './schemas/item-array';
import { rule } from './schemas/rule';
import { jsonformsConfig } from '../demo-page/formdata';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzSelectModule } from 'ng-zorro-antd/select';

import { FormsModule } from '@angular/forms';
import { NzCodeEditorModule } from 'ng-zorro-antd/code-editor';
import { wysiwygForm } from './schemas/wysiwyg-form';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { JsonPipe } from '@angular/common';

@Component({
  selector: 'app-playground-page',
  templateUrl: './playground-page.component.html',
  styleUrls: ['./playground-page.component.scss'],
  imports: [NzFormModule, NzSelectModule, FormsModule, NzCodeEditorModule, JsonFormsZorroModule, NzTabsModule, NzIconModule, JsonPipe],
})
export class PlaygroundPageComponent {
  renderers: JsonFormsRendererRegistryEntry[] = ngZorroRenderers;

  schema: JsonSchema = schema;
  uischema: UISchemaElement = uischema;

  schemaCode = JSON.stringify(schema, null, 2);
  uischemaCode = JSON.stringify(uischema, null, 2);
  jsonformsConfig = jsonformsConfig;
  jsonformsConfigCode = JSON.stringify(jsonformsConfig, null, 2);

  readonly options = [
    { label: 'Vertical Layout', value: 'default' },
    { label: 'Simple group with submit', value: 'group-button' },
    { label: 'Array', value: 'array' },
    { label: 'Simple array with one property', value: 'item-array' },
    { label: 'List with details', value: 'listDetails' },
    { label: 'Rule', value: 'rule' },
    { label: 'Wysiwyg Form', value: 'wysiwygForm' },
  ];
  loading: boolean;
  data: any = {};
  errors: any[] = [];
  parseError: string | null = null;

  log(type: string, $event: any) {
    console.log('======' + type + '======');
    console.log($event);
    console.log('============');
  }

  updateSchema($event: any) {
    const value = this.parse($event, 'Schema');
    if (value) {
      this.schema = value;
    }
  }

  updateUiSchema($event: any) {
    const value = this.parse($event, 'UI schema');
    if (value) {
      this.uischema = value;
    }
  }

  private parse(text: string, source: string): any {
    try {
      const value = JSON.parse(text);
      this.parseError = null;
      return value;
    } catch (e) {
      this.parseError = `${source}: ${(e as Error).message}`;
      return null;
    }
  }

  selectTemplate(template: string) {
    switch (template) {
      case 'group-button':
        this.schema = groupButton.schema;
        this.uischema = groupButton.uiSchema;
        break;
      case 'array':
        this.schema = array.schema;
        this.uischema = array.uiSchema;
        break;
      case 'item-array':
        this.schema = itemArray.schema;
        this.uischema = itemArray.uiSchema;
        break;
      case 'listDetails':
        this.schema = listDetails.schema;
        this.uischema = listDetails.uiSchema;
        break;
      case 'rule':
        this.schema = rule.schema;
        this.uischema = rule.uiSchema;
        break;
      case 'wysiwygForm':
        this.schema = wysiwygForm.schema;
        this.uischema = wysiwygForm.uiSchema;
        break;
      default:
        this.schema = schema;
        this.uischema = uischema;
        break;
    }
    this.data = {};
    this.parseError = null;
    this.updateSchemaCode();
  }

  updateSchemaCode() {
    this.schemaCode = JSON.stringify(this.schema, null, 2);
    this.uischemaCode = JSON.stringify(this.uischema, null, 2);
  }

  submitted(submitted: string, $event: any) {
    this.loading = true;
    setTimeout(() => (this.loading = false), 1000);
    this.log('submitted', $event);
  }

  updateConfig($event: any) {
    const value = this.parse($event, 'Config');
    if (value) {
      this.jsonformsConfig = value;
    }
  }
}
