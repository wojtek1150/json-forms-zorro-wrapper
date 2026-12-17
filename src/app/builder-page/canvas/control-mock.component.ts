import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { BuilderNode } from '../core/model';

/** Lightweight, non interactive sketch of a control shown on the canvas */
@Component({
  selector: 'fb-control-mock',
  imports: [NzIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let n = node();
    @switch (kind()) {
      @case ('check') {
        <div class="inline">
          <span class="box" [class.switch]="n.type === 'toggle'"></span>
          <span>{{ label() || '(no label)' }}</span>
        </div>
      }
      @case ('choices') {
        <div class="inline wrap">
          @for (option of choices(); track $index) {
            <span class="choice" [class.btn]="n.type === 'radioButton'">
              @if (n.type !== 'radioButton') {
                <span class="box" [class.round]="n.type === 'radio'"></span>
              }
              {{ option }}
            </span>
          }
          @if (!choices().length) {
            <span class="muted">No options</span>
          }
        </div>
      }
      @case ('slider') {
        <div class="slider"><span></span></div>
      }
      @case ('area') {
        <div class="input area">
          @if (n.type === 'wysiwyg') {
            <div class="toolbar"><b>B</b> <i>I</i> <u>U</u> <nz-icon nzType="link" /> <nz-icon nzType="unordered-list" /></div>
          }
          <span class="muted">{{ n.ui.placeholder || '' }}</span>
        </div>
      }
      @case ('upload') {
        <div class="upload"><nz-icon nzType="picture" /> Upload image</div>
      }
      @default {
        <div class="input">
          <span class="muted">{{ placeholder() }}</span>
          @if (suffix()) {
            <nz-icon [nzType]="suffix()" />
          }
        </div>
      }
    }
  `,
  styles: [
    `
      :host {
        display: block;
        pointer-events: none;
        font-size: 12px;
        color: #374151;
      }
      .input {
        height: 28px;
        border: 1px solid #d9d9d9;
        border-radius: 4px;
        background: #fff;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 8px;
        overflow: hidden;
        white-space: nowrap;
      }
      .area {
        height: 54px;
        align-items: flex-start;
        flex-direction: column;
        justify-content: flex-start;
        padding-top: 4px;
      }
      .toolbar {
        color: #6b7280;
        display: flex;
        gap: 8px;
        border-bottom: 1px solid #f0f0f0;
        width: 100%;
        padding-bottom: 2px;
      }
      .muted {
        color: #bfbfbf;
      }
      .inline {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .wrap {
        flex-wrap: wrap;
        gap: 4px 12px;
      }
      .choice {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .choice.btn {
        border: 1px solid #d9d9d9;
        padding: 1px 8px;
        border-radius: 4px;
        background: #fff;
      }
      .box {
        width: 14px;
        height: 14px;
        border: 1px solid #bfbfbf;
        border-radius: 3px;
        background: #fff;
        display: inline-block;
      }
      .box.round {
        border-radius: 50%;
      }
      .box.switch {
        width: 28px;
        border-radius: 8px;
        background: #bfbfbf;
        border: none;
      }
      .slider {
        height: 4px;
        background: #e5e7eb;
        border-radius: 2px;
        margin: 10px 4px;
        position: relative;
      }
      .slider span {
        position: absolute;
        left: 45%;
        top: -5px;
        width: 14px;
        height: 14px;
        border: 2px solid #1677ff;
        background: #fff;
        border-radius: 50%;
      }
      .upload {
        border: 1px dashed #d9d9d9;
        border-radius: 4px;
        padding: 10px;
        text-align: center;
        color: #8c8c8c;
        background: #fafafa;
      }
    `,
  ],
})
export class ControlMockComponent {
  readonly node = input.required<BuilderNode>();

  readonly label = computed(() => this.node().ui?.label ?? this.node().name);

  readonly kind = computed(() => {
    switch (this.node().type) {
      case 'checkbox':
      case 'toggle':
        return 'check';
      case 'radio':
      case 'radioButton':
      case 'checkboxGroup':
        return 'choices';
      case 'slider':
        return 'slider';
      case 'textarea':
      case 'wysiwyg':
        return 'area';
      case 'image':
        return 'upload';
      default:
        return 'input';
    }
  });

  readonly choices = computed(() => {
    const schema = this.node().schema || {};
    const source = schema['items'] && !Array.isArray(schema['items']) ? schema['items'] : schema;
    if (Array.isArray(source['enum'])) {
      return source['enum'].map(value => (typeof value === 'object' ? JSON.stringify(value) : String(value))).slice(0, 8);
    }
    if (Array.isArray(source['oneOf'])) {
      return source['oneOf'].map(option => option.title ?? String(option.const)).slice(0, 8);
    }
    return [];
  });

  readonly placeholder = computed(() => {
    const node = this.node();
    if (node.ui?.placeholder) {
      return node.ui.placeholder;
    }
    switch (node.type) {
      case 'select':
      case 'multiselect':
        return this.choices().join(', ') || 'Select';
      case 'password':
        return '••••••••';
      case 'dateRange':
        return 'Start date  →  End date';
      default:
        return '';
    }
  });

  readonly suffix = computed(() => {
    switch (this.node().type) {
      case 'select':
      case 'multiselect':
      case 'countryIso':
        return 'down';
      case 'date':
      case 'datetime':
      case 'dateRange':
        return 'calendar';
      case 'email':
        return 'mail';
      case 'googlePlaces':
        return 'environment';
      case 'mention':
        return 'user';
      case 'number':
      case 'integer':
        return 'column-height';
      default:
        return '';
    }
  });
}
