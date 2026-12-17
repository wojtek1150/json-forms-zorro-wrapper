import { Component } from '@angular/core';
import schema from './schema.json';
import uischema from './uischema.json';
import { formData, jsonformsConfig } from './formdata';
import {
  JsonFormsRendererRegistryEntry,
  JsonFormsZorroModule,
  JsonSchema,
  ngZorroRenderers,
  UISchemaElement,
} from '@wojtek1150/jsonforms-zorro-wrapper';
import { NzTabComponent, NzTabsComponent } from 'ng-zorro-antd/tabs';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzMessageService } from 'ng-zorro-antd/message';
import { JsonPipe } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-demo-page',
  templateUrl: './demo-page.component.html',
  styleUrls: ['./demo-page.component.scss'],
  imports: [NzTabsComponent, JsonFormsZorroModule, NzIconModule, NzButtonModule, JsonPipe, NzTabComponent, RouterLink],
})
export class DemoPageComponent {
  readonly installCommand = 'npm install @wojtek1150/jsonforms-zorro-wrapper';
  readonly features = [
    {
      icon: 'appstore',
      title: '20+ renderers',
      text: 'Inputs, dates, selects, rich text, uploads, places, mentions and more - all built on ng-zorro.',
    },
    { icon: 'layout', title: 'Layouts & wizards', text: 'Groups, cards, columns, tabs, steppers and repeaters described in a single UI schema.' },
    { icon: 'branches', title: 'Rules & validation', text: 'JSON schema validation with AJV plus conditional SHOW / HIDE / ENABLE / DISABLE rules.' },
    { icon: 'build', title: 'Visual builder', text: 'Drag & drop a form, tweak every option and export schema, UI schema and config.' },
  ];

  constructor(private message: NzMessageService) {}

  async copyInstall(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.installCommand);
      this.message.success('Install command copied');
    } catch {
      this.message.info(this.installCommand);
    }
  }

  schema: JsonSchema = schema;
  uischema: UISchemaElement = uischema;
  renderers: JsonFormsRendererRegistryEntry[] = ngZorroRenderers;
  formData = formData;
  jsonformsConfig = jsonformsConfig;
  readonly html = `
    <jsonforms
      [schema]="schema"
      [uischema]="uischema"
      [renderers]="ngZorroRenderers"
      [config]="yourCustomConfig"
      [(data)]="formData"
    ></jsonforms>
    `;

  log($event: any) {
    console.log('======');
    console.log('dataChange', $event);
    console.log('======');
  }

  onSubmit($event: any) {
    console.log('======');
    console.log('submitted', $event);
    console.log('======');
  }

  onCancel() {
    console.log('======');
    console.log('canceled');
    console.log('======');
  }
}
