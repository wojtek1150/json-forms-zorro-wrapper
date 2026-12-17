import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDropDownModule } from 'ng-zorro-antd/dropdown';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzSegmentedModule } from 'ng-zorro-antd/segmented';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NodeListComponent } from './canvas/node-list.component';
import { BuilderStore } from './core/builder-store.service';
import { downloadText, parseJson, readFile } from './core/io';
import { importBundle } from './core/importer';
import { FORM_TEMPLATES, FormTemplate } from './core/templates';
import { InspectorComponent } from './inspector/inspector.component';
import { CodeViewComponent, EXPORTS, exportContent, ExportKind } from './panels/code-view.component';
import { PaletteComponent } from './panels/palette.component';
import { PreviewComponent } from './panels/preview.component';

type View = 'Design' | 'Split' | 'Preview' | 'Code';

@Component({
  selector: 'app-builder-page',
  templateUrl: './builder-page.component.html',
  styleUrls: ['./builder-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [BuilderStore],
  imports: [
    FormsModule,
    NzAlertModule,
    NzButtonModule,
    NzDropDownModule,
    NzIconModule,
    NzInputModule,
    NzModalModule,
    NzSegmentedModule,
    NzTabsModule,
    NzTooltipModule,
    NodeListComponent,
    InspectorComponent,
    PaletteComponent,
    PreviewComponent,
    CodeViewComponent,
  ],
})
export class BuilderPageComponent {
  readonly store = inject(BuilderStore);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);

  readonly views: View[] = ['Design', 'Split', 'Preview', 'Code'];
  readonly view = signal<View>('Split');
  readonly templates = FORM_TEMPLATES;
  readonly exports = EXPORTS;

  // import dialog
  readonly importOpen = signal(false);
  readonly importError = signal<string | null>(null);
  importSchema = '';
  importUiSchema = '';
  importConfig = '';

  setView(view: View | number): void {
    this.view.set(typeof view === 'number' ? this.views[view] : view);
  }

  // ==================== TEMPLATES ====================

  newForm(): void {
    if (!this.store.nodes().length) {
      this.store.clear();
      return;
    }
    this.modal.confirm({
      nzTitle: 'Start a new form?',
      nzContent: 'The current form will be cleared. You can still undo this action.',
      nzOkText: 'Clear',
      nzOkDanger: true,
      nzOnOk: () => this.store.clear(),
    });
  }

  loadTemplate(template: FormTemplate): void {
    const load = () => {
      const result = this.store.importForm(template.schema, template.uischema, template.config);
      this.store.previewData.set({});
      this.message.success(`Template "${template.name}" loaded`);
      if (result.warnings.length) {
        this.message.warning(result.warnings.join(' '));
      }
    };
    if (!this.store.nodes().length) {
      load();
      return;
    }
    this.modal.confirm({
      nzTitle: `Load "${template.name}"?`,
      nzContent: 'The current form will be replaced. You can still undo this action.',
      nzOkText: 'Load template',
      nzOnOk: load,
    });
  }

  // ==================== EXPORT ====================

  download(kind: ExportKind): void {
    const item = EXPORTS.find(e => e.kind === kind);
    downloadText(item.file, exportContent(this.store, kind), item.language === 'json' ? 'application/json' : 'text/plain');
  }

  downloadAll(): void {
    EXPORTS.forEach((item, i) => setTimeout(() => this.download(item.kind), i * 250));
  }

  // ==================== IMPORT ====================

  openImport(): void {
    this.importSchema = '';
    this.importUiSchema = '';
    this.importConfig = '';
    this.importError.set(null);
    this.importOpen.set(true);
  }

  async importFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }
    try {
      const text = await readFile(file);
      const result = importBundle(text);
      this.store.load(result);
      const parsed = JSON.parse(text);
      this.store.previewData.set(parsed?.data && typeof parsed.data === 'object' ? parsed.data : {});
      this.importOpen.set(false);
      this.reportImport(file.name, result.warnings);
    } catch (e) {
      this.importError.set((e as Error).message);
    }
  }

  importPasted(): void {
    const schema = parseJson(this.importSchema);
    const uischema = parseJson(this.importUiSchema);
    const config = parseJson(this.importConfig);
    const error = schema.error || uischema.error || config.error;
    if (error) {
      this.importError.set(`Invalid JSON: ${error}`);
      return;
    }
    if (!schema.value && !uischema.value) {
      this.importError.set('Paste at least a schema or an UI schema.');
      return;
    }
    try {
      // a whole bundle pasted into the schema field
      if (schema.value?.schema || schema.value?.uischema) {
        const result = importBundle(schema.value);
        this.store.load(result);
        this.importOpen.set(false);
        this.reportImport('bundle', result.warnings);
        return;
      }
      const result = this.store.importForm(schema.value ?? { type: 'object', properties: {} }, uischema.value ?? null, config.value);
      this.importOpen.set(false);
      this.reportImport('JSON', result.warnings);
    } catch (e) {
      this.importError.set((e as Error).message);
    }
  }

  private reportImport(source: string, warnings: string[]): void {
    this.message.success(`Form imported from ${source}`);
    if (warnings.length) {
      this.modal.warning({
        nzTitle: 'Imported with warnings',
        nzContent: warnings.map(w => `• ${w}`).join('<br/>'),
      });
    }
  }

  // ==================== CANVAS ====================

  clearSelection(): void {
    this.store.select(null);
  }

  /** dragover not handled by any drop zone */
  onPageDragOver(): void {
    if (this.store.dropTarget()) {
      this.store.dropTarget.set(null);
    }
  }

  @HostListener('document:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    const typing =
      target && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable || !!target.closest('.monaco-editor'));
    const mod = event.ctrlKey || event.metaKey;
    if (mod && event.key.toLowerCase() === 'z' && !typing) {
      event.preventDefault();
      event.shiftKey ? this.store.redo() : this.store.undo();
      return;
    }
    if (mod && event.key.toLowerCase() === 'y' && !typing) {
      event.preventDefault();
      this.store.redo();
      return;
    }
    if (typing) {
      return;
    }
    const selected = this.store.selectedId();
    if (!selected) {
      return;
    }
    if (event.key === 'Delete') {
      event.preventDefault();
      this.store.remove(selected);
    } else if (mod && event.key.toLowerCase() === 'd') {
      event.preventDefault();
      this.store.duplicate(selected);
    } else if (event.key === 'Escape') {
      this.store.select(null);
    } else if (event.altKey && event.key === 'ArrowUp') {
      event.preventDefault();
      this.store.moveBy(selected, -1);
    } else if (event.altKey && event.key === 'ArrowDown') {
      event.preventDefault();
      this.store.moveBy(selected, 1);
    }
  }
}
