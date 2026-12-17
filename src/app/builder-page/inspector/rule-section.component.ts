import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzSegmentedModule } from 'ng-zorro-antd/segmented';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { BuilderStore } from '../core/builder-store.service';
import { BuilderNode, FieldRef } from '../core/model';
import { RULE_EFFECTS, RULE_OPERATORS, ruleToSimple, SimpleCondition, SimpleRule, simpleToRule } from '../core/rules';
import { JsonFieldComponent } from './json-field.component';

@Component({
  selector: 'fb-rule-section',
  imports: [
    FormsModule,
    NzButtonModule,
    NzIconModule,
    NzInputModule,
    NzInputNumberModule,
    NzSegmentedModule,
    NzSelectModule,
    NzSwitchModule,
    JsonFieldComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './rule-section.component.html',
  styles: [
    `
      :host {
        display: block;
      }
      .condition {
        border: 1px solid #f0f0f0;
        background: #fafafa;
        border-radius: 6px;
        padding: 8px;
        margin-bottom: 8px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .condition-head {
        display: flex;
        gap: 6px;
        align-items: center;
      }
      .condition-head nz-select {
        flex: 1;
        min-width: 0;
      }
      .join {
        text-align: center;
        font-size: 11px;
        color: #8c8c8c;
        margin: -4px 0 4px;
      }
    `,
  ],
})
export class RuleSectionComponent {
  readonly store = inject(BuilderStore);
  readonly node = input.required<BuilderNode>();

  readonly effects = RULE_EFFECTS;
  readonly operators = RULE_OPERATORS;
  readonly forceAdvanced = signal(false);

  readonly rule = computed(() => this.node().ui.rule as Record<string, any> | undefined);
  readonly simple = computed<SimpleRule | null>(() => (this.rule() ? ruleToSimple(this.rule()) : null));
  readonly advanced = computed(() => this.forceAdvanced() || (!!this.rule() && !this.simple()));
  readonly fields = computed<FieldRef[]>(() => this.store.fieldsForRules(this.node().id));

  readonly mode = computed(() => (this.advanced() ? 1 : 0));

  enable(enabled: boolean): void {
    if (!enabled) {
      this.store.setUi(this.node().id, 'rule', undefined);
      return;
    }
    const first = this.fields()[0];
    const simple: SimpleRule = {
      effect: 'SHOW',
      combinator: 'AND',
      required: false,
      conditions: [first ? this.defaultCondition(first) : { scope: '', op: 'filled' }],
    };
    this.store.setUi(this.node().id, 'rule', simpleToRule(simple));
  }

  setMode(index: number): void {
    if (index === 0 && this.rule() && !this.simple()) {
      // cannot convert - keep advanced
      this.forceAdvanced.set(true);
      return;
    }
    this.forceAdvanced.set(index === 1);
  }

  update(fn: (rule: SimpleRule) => void, key?: string): void {
    const current = this.simple();
    if (!current) {
      return;
    }
    const copy: SimpleRule = JSON.parse(JSON.stringify(current));
    fn(copy);
    this.store.updateNode(this.node().id, node => (node.ui.rule = simpleToRule(copy)), key ? `rule.${key}` : undefined);
  }

  setEffect(effect: SimpleRule['effect']): void {
    this.update(rule => (rule.effect = effect));
  }

  setCombinator(combinator: SimpleRule['combinator']): void {
    this.update(rule => (rule.combinator = combinator));
  }

  setRequired(required: boolean): void {
    this.update(rule => (rule.required = required));
  }

  setField(index: number, scope: string): void {
    const field = this.fields().find(f => f.scope === scope);
    this.update(rule => (rule.conditions[index] = field ? this.defaultCondition(field) : { scope, op: 'filled' }));
  }

  setOperator(index: number, op: SimpleCondition['op']): void {
    this.update(rule => {
      const condition = rule.conditions[index];
      condition.op = op;
      const needs = this.operatorMeta(op).needsValue;
      if (needs === 'list') {
        condition.value = Array.isArray(condition.value) ? condition.value : condition.value !== undefined ? [condition.value] : [];
      } else if (needs === 'number') {
        condition.value = typeof condition.value === 'number' ? condition.value : 0;
      } else if (needs === 'none') {
        delete condition.value;
      } else if (Array.isArray(condition.value)) {
        condition.value = condition.value[0];
      }
    });
  }

  setValue(index: number, value: any): void {
    this.update(rule => (rule.conditions[index].value = value), `value.${index}`);
  }

  addCondition(): void {
    const first = this.fields()[0];
    this.update(rule => rule.conditions.push(first ? this.defaultCondition(first) : { scope: '', op: 'filled' }));
  }

  removeCondition(index: number): void {
    this.update(rule => rule.conditions.splice(index, 1));
  }

  applyJson(value: any): void {
    this.store.setUi(this.node().id, 'rule', value || undefined);
  }

  operatorMeta(op: string) {
    return this.operators.find(o => o.value === op) ?? this.operators[0];
  }

  fieldOf(scope: string): FieldRef | undefined {
    return this.fields().find(f => f.scope === scope);
  }

  /** Possible values for the value picker (enum options, booleans) */
  valuesOf(scope: string): any[] {
    const field = this.fieldOf(scope);
    if (!field) {
      return [];
    }
    const schema = field.node.schema || {};
    const target = schema['type'] === 'array' ? schema['items'] || {} : schema;
    if (Array.isArray(target['enum'])) {
      return target['enum'];
    }
    if (Array.isArray(target['oneOf'])) {
      return target['oneOf'].map(o => o.const);
    }
    if (schema['type'] === 'boolean') {
      return [true, false];
    }
    return [];
  }

  isNumeric(scope: string): boolean {
    const type = this.fieldOf(scope)?.node.schema?.['type'];
    return type === 'number' || type === 'integer';
  }

  operatorsFor(scope: string) {
    const type = this.fieldOf(scope)?.node.schema?.['type'];
    return this.operators.filter(op => {
      switch (op.value) {
        case 'true':
        case 'false':
          return type === 'boolean' || !type;
        case 'gt':
        case 'gte':
        case 'lt':
        case 'lte':
          return type === 'number' || type === 'integer' || !type;
        case 'contains':
          return type === 'array' || !type;
        case 'pattern':
          return type === 'string' || !type;
        case 'in':
        case 'notIn':
        case 'eq':
        case 'neq':
          return type !== 'array';
        default:
          return true;
      }
    });
  }

  private defaultCondition(field: FieldRef): SimpleCondition {
    const type = field.node.schema?.['type'];
    if (type === 'boolean') {
      return { scope: field.scope, op: 'true' };
    }
    const values = this.valuesOf(field.scope);
    if (values.length) {
      return type === 'array' ? { scope: field.scope, op: 'contains', value: values[0] } : { scope: field.scope, op: 'eq', value: values[0] };
    }
    return { scope: field.scope, op: 'filled' };
  }

  label(value: any): string {
    return typeof value === 'string' ? value : JSON.stringify(value);
  }
}
