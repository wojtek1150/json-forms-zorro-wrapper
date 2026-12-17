import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { BuilderStore } from '../core/builder-store.service';
import { isControlType } from '../core/model';
import { typeIcon, typeLabel } from '../core/palette';
import { ancestorsOf } from '../core/tree';
import { FormSettingsComponent } from './form-settings.component';
import { GeneralSectionComponent } from './general-section.component';
import { JsonSectionComponent } from './json-section.component';
import { OptionsSectionComponent } from './options-section.component';
import { RuleSectionComponent } from './rule-section.component';
import { ValidationSectionComponent } from './validation-section.component';

@Component({
  selector: 'fb-inspector',
  imports: [
    NzButtonModule,
    NzIconModule,
    NzTabsModule,
    NzTooltipModule,
    FormSettingsComponent,
    GeneralSectionComponent,
    JsonSectionComponent,
    OptionsSectionComponent,
    RuleSectionComponent,
    ValidationSectionComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (store.selectedNode(); as node) {
      <div class="header">
        <div class="crumbs">
          <a (click)="store.select(null)">Form</a>
          @for (a of ancestors(); track a.id) {
            <span>/</span><a (click)="store.select(a.id)">{{ store.describe(a) }}</a>
          }
        </div>
        <div class="title">
          <nz-icon [nzType]="typeIcon(node.type)" />
          <span class="name">{{ store.describe(node) }}</span>
          <span class="type">{{ typeLabel(node.type) }}</span>
          <span class="spacer"></span>
          <button nz-button nzType="text" nzSize="small" nz-tooltip nzTooltipTitle="Duplicate (Ctrl+D)" (click)="store.duplicate(node.id)">
            <nz-icon nzType="copy" />
          </button>
          <button nz-button nzType="text" nzSize="small" nzDanger nz-tooltip nzTooltipTitle="Delete (Del)" (click)="store.remove(node.id)">
            <nz-icon nzType="delete" />
          </button>
          <button nz-button nzType="text" nzSize="small" nz-tooltip nzTooltipTitle="Close (Esc)" (click)="store.select(null)">
            <nz-icon nzType="close" />
          </button>
        </div>
      </div>
      <!-- re-create sections when selection changes -->
      @for (n of [node]; track n.id) {
        <nz-tabs nzSize="small" [nzSelectedIndex]="clampTab(node.type)" (nzSelectedIndexChange)="tabIndex.set($event)" [nzAnimated]="false">
          <nz-tab nzTitle="General">
            <ng-template nz-tab
              ><div class="pane"><fb-general-section [node]="node" /></div
            ></ng-template>
          </nz-tab>
          @if (isControl(node.type)) {
            <nz-tab nzTitle="Validation">
              <ng-template nz-tab
                ><div class="pane"><fb-validation-section [node]="node" /></div
              ></ng-template>
            </nz-tab>
          }
          @if (isControl(node.type) || node.type === 'stepper' || node.type === 'tabs') {
            <nz-tab nzTitle="Options">
              <ng-template nz-tab
                ><div class="pane"><fb-options-section [node]="node" /></div
              ></ng-template>
            </nz-tab>
          }
          <nz-tab [nzTitle]="logicTitle">
            <ng-template nz-tab
              ><div class="pane"><fb-rule-section [node]="node" /></div
            ></ng-template>
          </nz-tab>
          <ng-template #logicTitle
            >Logic
            @if (node.ui.rule) {
              <span class="dot"></span>
            }
          </ng-template>
          <nz-tab nzTitle="JSON">
            <ng-template nz-tab
              ><div class="pane"><fb-json-section [node]="node" /></div
            ></ng-template>
          </nz-tab>
        </nz-tabs>
      }
    } @else {
      <div class="header">
        <div class="title">
          <nz-icon nzType="setting" />
          <span class="name">Form settings</span>
        </div>
        <div class="fb-help">Select an element on the canvas to edit it.</div>
      </div>
      <div class="pane"><fb-form-settings /></div>
    }
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 0;
      }
      .header {
        padding: 10px 14px 0;
        border-bottom: 1px solid #f0f0f0;
        padding-bottom: 8px;
      }
      .crumbs {
        font-size: 11px;
        color: #9ca3af;
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        margin-bottom: 4px;
      }
      .crumbs a {
        color: #6b7280;
      }
      .crumbs a:hover {
        color: #1677ff;
      }
      .title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 15px;
      }
      .title nz-icon {
        color: #1677ff;
      }
      .name {
        font-weight: 600;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        min-width: 0;
      }
      .type {
        font-size: 11px;
        color: #6b7280;
        background: #f3f4f6;
        border-radius: 8px;
        padding: 0 6px;
        white-space: nowrap;
      }
      .spacer {
        flex: 1;
      }
      nz-tabs {
        flex: 1;
        min-height: 0;
      }
      :host ::ng-deep .ant-tabs-nav {
        padding: 0 8px;
        margin-bottom: 0;
      }
      :host ::ng-deep .ant-tabs-tab + .ant-tabs-tab {
        margin-left: 10px !important;
      }
      .pane {
        padding: 12px 14px 40px;
        overflow: auto;
      }
      :host > .pane {
        flex: 1;
      }
      :host ::ng-deep .ant-tabs-content-holder {
        overflow: auto;
      }
      :host ::ng-deep .ant-tabs {
        height: 100%;
        display: flex;
        flex-direction: column;
      }
      .dot {
        display: inline-block;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #f59e0b;
        margin-left: 4px;
        vertical-align: middle;
      }
    `,
  ],
})
export class InspectorComponent {
  readonly store = inject(BuilderStore);
  readonly tabIndex = signal(0);
  readonly isControl = isControlType;
  readonly typeIcon = typeIcon;
  readonly typeLabel = typeLabel;

  clampTab(type: string): number {
    const count = isControlType(type as any) ? 5 : type === 'tabs' || type === 'stepper' ? 4 : 3;
    return Math.min(this.tabIndex(), count - 1);
  }

  readonly ancestors = computed(() => {
    const id = this.store.selectedId();
    return id ? ancestorsOf(this.store.nodes(), id) : [];
  });
}
