import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCodeEditorModule } from 'ng-zorro-antd/code-editor';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSegmentedModule } from 'ng-zorro-antd/segmented';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { BuilderStore } from '../core/builder-store.service';
import { buildAngularComponent } from '../core/generator';
import { copyText, downloadText, parseJson, toJson } from '../core/io';

export type ExportKind = 'schema' | 'uischema' | 'config' | 'data' | 'bundle' | 'angular';

export const EXPORTS: { kind: ExportKind; label: string; file: string; editable: boolean; language: string }[] = [
  { kind: 'schema', label: 'Schema', file: 'schema.json', editable: true, language: 'json' },
  { kind: 'uischema', label: 'UI schema', file: 'uischema.json', editable: true, language: 'json' },
  { kind: 'config', label: 'Config', file: 'config.json', editable: true, language: 'json' },
  { kind: 'data', label: 'Data', file: 'data.json', editable: true, language: 'json' },
  { kind: 'bundle', label: 'Bundle', file: 'form.json', editable: true, language: 'json' },
  { kind: 'angular', label: 'Angular', file: 'generated-form.component.ts', editable: false, language: 'typescript' },
];

/** Generates content of a single export */
export const exportContent = (store: BuilderStore, kind: ExportKind): string => {
  switch (kind) {
    case 'schema':
      return toJson(store.schema());
    case 'uischema':
      return toJson(store.uischema());
    case 'config':
      return toJson(store.config());
    case 'data':
      return toJson(store.previewData() ?? {});
    case 'bundle':
      return toJson(store.bundle());
    case 'angular':
      return buildAngularComponent(store.state());
  }
};

@Component({
  selector: 'fb-code-view',
  imports: [FormsModule, NzButtonModule, NzCodeEditorModule, NzIconModule, NzSegmentedModule, NzTooltipModule, NzAlertModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bar">
      <nz-segmented nzSize="small" data-test="code-tabs" [nzOptions]="labels" [ngModel]="currentLabel()" (ngModelChange)="selectLabel($event)" />
      <span class="spacer"></span>
      @if (editing()) {
        <button nz-button nzSize="small" nzType="primary" data-test="code-apply" (click)="apply()"><nz-icon nzType="check" /> Apply</button>
        <button nz-button nzSize="small" (click)="cancelEdit()">Cancel</button>
      } @else {
        @if (current().editable) {
          <button nz-button nzSize="small" data-test="code-edit" (click)="startEdit()"><nz-icon nzType="edit" /> Edit</button>
        }
        <button nz-button nzSize="small" data-test="code-copy" (click)="copy()"><nz-icon nzType="copy" /> Copy</button>
        <button nz-button nzSize="small" nzType="primary" data-test="code-download" (click)="download()">
          <nz-icon nzType="download" /> {{ current().file }}
        </button>
      }
    </div>
    @if (editing()) {
      <nz-alert
        nzType="warning"
        nzShowIcon
        [nzMessage]="
          current().kind === 'data' ? 'Applying replaces the preview data.' : 'Applying rebuilds the whole form from JSON (undo is available).'
        "
      />
    }
    @if (error()) {
      <nz-alert nzType="error" nzShowIcon [nzMessage]="error()" />
    }
    <div class="editor-wrap">
      @if (editing()) {
        <nz-code-editor
          class="editor"
          [nzEditorOption]="{
            language: current().language,
            readOnly: false,
            minimap: { enabled: false },
            automaticLayout: true,
            scrollBeyondLastLine: false,
          }"
          [(ngModel)]="draft"
        />
      } @else {
        @for (k of [kind()]; track k) {
          <nz-code-editor
            class="editor"
            [nzEditorOption]="{
              language: current().language,
              readOnly: true,
              minimap: { enabled: false },
              automaticLayout: true,
              scrollBeyondLastLine: false,
            }"
            [ngModel]="content()"
          />
        }
      }
      <pre class="fallback" data-test="code-content">{{ content() }}</pre>
    </div>
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 0;
      }
      .bar {
        display: flex;
        gap: 8px;
        align-items: center;
        padding: 6px 10px;
        border-bottom: 1px solid #f0f0f0;
        flex-wrap: wrap;
      }
      .spacer {
        flex: 1;
      }
      .editor-wrap {
        flex: 1;
        min-height: 0;
        position: relative;
      }
      .editor {
        position: absolute;
        inset: 0;
        display: block;
      }
      .fallback {
        display: none;
      }
    `,
  ],
})
export class CodeViewComponent {
  readonly store = inject(BuilderStore);
  private readonly message = inject(NzMessageService);

  readonly exports = EXPORTS;
  readonly labels = EXPORTS.map(e => e.label);
  readonly kind = signal<ExportKind>('schema');
  readonly editing = signal(false);
  readonly error = signal<string | null>(null);
  draft = '';

  readonly current = computed(() => EXPORTS.find(e => e.kind === this.kind()));
  readonly currentLabel = computed(() => this.current().label);
  readonly content = computed(() => {
    // read all sources so the editor refreshes on every change
    this.store.state();
    this.store.previewData();
    return exportContent(this.store, this.kind());
  });

  selectLabel(label: string | number): void {
    const item = typeof label === 'number' ? EXPORTS[label] : EXPORTS.find(e => e.label === label);
    if (item) {
      this.cancelEdit();
      this.kind.set(item.kind);
    }
  }

  async copy(): Promise<void> {
    const ok = await copyText(this.content());
    ok ? this.message.success(`${this.current().label} copied to clipboard`) : this.message.error('Copy failed');
  }

  download(): void {
    const item = this.current();
    downloadText(item.file, this.content(), item.language === 'json' ? 'application/json' : 'text/plain');
  }

  startEdit(): void {
    this.draft = this.content();
    this.error.set(null);
    this.editing.set(true);
  }

  cancelEdit(): void {
    this.editing.set(false);
    this.error.set(null);
  }

  apply(): void {
    const { value, error } = parseJson(this.draft);
    if (error) {
      this.error.set(`Invalid JSON: ${error}`);
      return;
    }
    try {
      switch (this.kind()) {
        case 'schema':
          this.store.importForm(value, this.store.uischema(), this.store.config());
          break;
        case 'uischema':
          this.store.importForm(this.store.schema(), value, this.store.config());
          break;
        case 'config':
          this.store.updateSettings(settings => (settings.config = value || {}));
          break;
        case 'data':
          this.store.previewData.set(value || {});
          break;
        case 'bundle': {
          if (!value?.schema && !value?.uischema) {
            throw new Error('Bundle needs "schema" and "uischema" keys');
          }
          const result = this.store.importForm(value.schema, value.uischema, value.config);
          if (value.data) {
            this.store.previewData.set(value.data);
          }
          if (result.warnings.length) {
            this.message.warning(result.warnings.join(' '), { nzDuration: 6000 });
          }
          break;
        }
      }
      this.editing.set(false);
      this.error.set(null);
      this.message.success(`${this.current().label} applied`);
    } catch (e) {
      this.error.set((e as Error).message);
    }
  }
}
