import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { NzMessageService } from 'ng-zorro-antd/message';
import { BuilderStore } from '../core/builder-store.service';
import { uiElement } from '../core/generator';
import { BuilderNode, isControlType } from '../core/model';
import { JsonFieldComponent } from './json-field.component';

/** Raw JSON editing of a single node: its UI schema element and (for controls) the property schema */
@Component({
  selector: 'fb-json-section',
  imports: [JsonFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fb-section">UI schema element</div>
    <fb-json-field testId="ui-json" [value]="uiValue()" [minRows]="6" [maxRows]="24" (valueChange)="applyUi($event)" />
    <p class="fb-help">
      @if (isControl()) {
        Changing <code>scope</code> renames the property.
      }
      @if (hasChildren()) {
        Child elements are managed on the canvas and are omitted here.
      }
    </p>
    @if (isControl()) {
      <div class="fb-section">Property schema</div>
      <fb-json-field testId="schema-json" [value]="schemaValue()" [minRows]="6" [maxRows]="24" (valueChange)="applySchema($event)" />
      @if (node().type === 'array') {
        <p class="fb-help"><code>items.properties</code> and <code>items.required</code> are generated from the repeater children.</p>
      }
    }
    @if (error()) {
      <p class="fb-error">{{ error() }}</p>
    }
  `,
  styles: [':host { display: block; }'],
})
export class JsonSectionComponent {
  readonly store = inject(BuilderStore);
  private readonly message = inject(NzMessageService);
  readonly node = input.required<BuilderNode>();
  readonly error = signal<string | null>(null);

  readonly isControl = computed(() => isControlType(this.node().type));
  readonly hasChildren = computed(() => !!this.node().children);

  readonly uiValue = computed(() => {
    const node = this.node();
    const element = uiElement({ ...node, children: [] });
    delete element['elements'];
    if (node.type === 'array' && element['options']) {
      delete element['options'].detail;
      if (!Object.keys(element['options']).length) {
        delete element['options'];
      }
    }
    return element;
  });

  readonly schemaValue = computed(() => {
    const node = this.node();
    const schema = JSON.parse(JSON.stringify(node.schema || {}));
    if (node.type === 'array' && schema.items) {
      delete schema.items.properties;
      delete schema.items.required;
    }
    return schema;
  });

  applyUi(value: any): void {
    this.error.set(null);
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      this.error.set('UI schema element must be an object.');
      return;
    }
    const node = this.node();
    const { type, scope, elements, ...ui } = value;
    if (this.isControl() && scope && scope !== `#/properties/${node.name}`) {
      const match = /^#\/properties\/([^/]+)$/.exec(scope);
      if (!match) {
        this.error.set('Scope must have form #/properties/<name>.');
        return;
      }
      const renameError = this.store.rename(node.id, match[1]);
      if (renameError) {
        this.error.set(renameError);
        return;
      }
    }
    if (node.type === 'stepper' && ui.options) {
      delete ui.options.variant;
    }
    if (node.type === 'array' && node.ui.options?.detail === undefined && ui.options?.detail) {
      delete ui.options.detail;
    }
    this.store.updateNode(node.id, n => (n.ui = ui));
    this.message.success('UI schema element applied');
  }

  applySchema(value: any): void {
    this.error.set(null);
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      this.error.set('Property schema must be an object.');
      return;
    }
    this.store.updateNode(this.node().id, n => (n.schema = value));
    this.message.success('Property schema applied');
  }
}
