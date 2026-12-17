import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { JsonFormsZorroModule, ngZorroRenderers } from '@wojtek1150/jsonforms-zorro-wrapper';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSegmentedModule } from 'ng-zorro-antd/segmented';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { NzBadgeModule } from 'ng-zorro-antd/badge';
import { BuilderStore } from '../core/builder-store.service';
import { toJson } from '../core/io';

type Device = 'Desktop' | 'Tablet' | 'Mobile';

@Component({
  selector: 'fb-preview',
  imports: [
    FormsModule,
    JsonFormsZorroModule,
    NzButtonModule,
    NzIconModule,
    NzSegmentedModule,
    NzSelectModule,
    NzSwitchModule,
    NzTooltipModule,
    NzBadgeModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bar">
      <nz-segmented nzSize="small" [nzOptions]="devices" [ngModel]="device()" (ngModelChange)="device.set($event)" />
      <nz-select
        nzSize="small"
        class="mode"
        [ngModel]="validationMode()"
        (ngModelChange)="validationMode.set($event)"
        nz-tooltip
        nzTooltipTitle="Validation mode"
      >
        <nz-option nzValue="ValidateAndShow" nzLabel="Validate & show" />
        <nz-option nzValue="ValidateAndHide" nzLabel="Validate & hide" />
        <nz-option nzValue="NoValidation" nzLabel="No validation" />
      </nz-select>
      <label class="ro">Read only <nz-switch nzSize="small" [ngModel]="readonly()" (ngModelChange)="readonly.set($event)" /></label>
      <span class="spacer"></span>
      <button nz-button nzSize="small" nz-tooltip nzTooltipTitle="Clear form data" (click)="resetData()"><nz-icon nzType="clear" /></button>
      <button nz-button nzSize="small" [nzType]="showData() ? 'primary' : 'default'" (click)="showData.set(!showData())" data-test="toggle-data">
        <nz-badge nzSize="small" [nzCount]="errors().length" [nzOffset]="[8, -4]"><span>Data</span></nz-badge>
      </button>
    </div>
    <div class="stage">
      <div class="paper" [class.tablet]="device() === 'Tablet'" [class.mobile]="device() === 'Mobile'" data-test="preview">
        @if (hasContent()) {
          @for (key of [renderKey()]; track key) {
            <jsonforms
              [schema]="store.schema()"
              [uischema]="$any(store.uischema())"
              [config]="store.previewConfig()"
              [renderers]="renderers"
              [readonly]="readonly()"
              [validationMode]="$any(validationMode())"
              [data]="store.previewData()"
              (dataChange)="store.previewData.set($event)"
              (errors)="errors.set($event || [])"
              (submitted)="onSubmit($event)"
              (canceled)="onCancel()"
            />
          }
        } @else {
          <div class="empty">The preview appears when you add the first element.</div>
        }
      </div>
    </div>
    @if (showData()) {
      <div class="data">
        <div class="data-col">
          <h5>Data</h5>
          <pre data-test="preview-data">{{ json(store.previewData()) }}</pre>
        </div>
        <div class="data-col">
          <h5>Errors ({{ errors().length }})</h5>
          <pre>{{ errorsText() }}</pre>
        </div>
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 0;
        background: #f3f4f6;
      }
      .bar {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 10px;
        background: #fff;
        border-bottom: 1px solid #f0f0f0;
        flex-wrap: wrap;
      }
      .mode {
        width: 140px;
      }
      .ro {
        font-size: 12px;
        color: #4b5563;
        display: flex;
        gap: 4px;
        align-items: center;
      }
      .spacer {
        flex: 1;
      }
      .stage {
        flex: 1;
        overflow: auto;
        padding: 16px;
      }
      .paper {
        background: #fff;
        margin: 0 auto;
        padding: 20px 24px;
        border-radius: 8px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
        max-width: 960px;
        transition: max-width 0.2s;
      }
      .paper.tablet {
        max-width: 768px;
      }
      .paper.mobile {
        max-width: 380px;
        padding: 16px;
      }
      .empty {
        color: #9ca3af;
        text-align: center;
        padding: 60px 0;
      }
      .data {
        display: flex;
        gap: 8px;
        border-top: 1px solid #e5e7eb;
        background: #fff;
        height: 34%;
        min-height: 140px;
      }
      .data-col {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        padding: 6px 10px;
      }
      .data-col + .data-col {
        border-left: 1px solid #f0f0f0;
      }
      h5 {
        margin: 0 0 4px;
        font-size: 11px;
        text-transform: uppercase;
        color: #6b7280;
      }
      pre {
        flex: 1;
        overflow: auto;
        margin: 0;
        font-size: 12px;
        background: #f9fafb;
        padding: 6px;
        border-radius: 4px;
      }
    `,
  ],
})
export class PreviewComponent {
  readonly store = inject(BuilderStore);
  private readonly message = inject(NzMessageService);
  readonly renderers = ngZorroRenderers;
  readonly devices: Device[] = ['Desktop', 'Tablet', 'Mobile'];

  readonly device = signal<Device>('Desktop');
  readonly validationMode = signal('ValidateAndShow');
  readonly readonly = signal(false);
  readonly showData = signal(false);
  readonly errors = signal<any[]>([]);

  readonly hasContent = computed(() => this.store.nodes().length > 0);

  /** Re-create the form whenever schemas / preview settings change, so every renderer starts from a clean state */
  private readonly resetTick = signal(0);
  private version = 0;
  private lastSignature = '';
  readonly renderKey = computed(() => {
    const signature = JSON.stringify([
      this.resetTick(),
      this.store.schema(),
      this.store.uischema(),
      this.store.config(),
      this.readonly(),
      this.validationMode(),
    ]);
    if (signature !== this.lastSignature) {
      this.lastSignature = signature;
      this.version++;
    }
    return this.version;
  });

  readonly errorsText = computed(() =>
    this.errors().length
      ? this.errors()
          .map(e => `${e.instancePath || '/'}: ${e.message}`)
          .join('\n')
      : 'No validation errors',
  );

  json(value: unknown): string {
    return toJson(value ?? {});
  }

  resetData(): void {
    this.store.previewData.set({});
    this.resetTick.update(v => v + 1);
  }

  onSubmit(data: unknown): void {
    this.message.success('Form submitted - see data panel');
    this.showData.set(true);
    console.log('[form builder] submitted', data);
  }

  onCancel(): void {
    this.message.info('Cancel clicked');
  }
}
