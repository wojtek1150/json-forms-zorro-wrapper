import { ChangeDetectionStrategy, Component, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { parseJson, toJson } from '../core/io';

/** Textarea editing a JSON value. Emits parsed value on "Apply" (or blur when autoApply) */
@Component({
  selector: 'fb-json-field',
  imports: [FormsModule, NzButtonModule, NzInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <textarea
      nz-input
      class="fb-code"
      spellcheck="false"
      [attr.data-test]="testId()"
      [nzAutosize]="{ minRows: minRows(), maxRows: maxRows() }"
      [placeholder]="placeholder()"
      [ngModel]="text()"
      (ngModelChange)="onInput($event)"
      (blur)="autoApply() && apply()"
    ></textarea>
    @if (error()) {
      <div class="fb-error">{{ error() }}</div>
    }
    @if (!autoApply()) {
      <div class="fb-actions">
        <button
          nz-button
          nzSize="small"
          nzType="primary"
          [disabled]="!dirty() || !!error()"
          [attr.data-test]="testId() ? testId() + '-apply' : null"
          (click)="apply()"
        >
          Apply
        </button>
        <button nz-button nzSize="small" [disabled]="!dirty()" (click)="reset()">Revert</button>
      </div>
    }
  `,
  styles: [':host { display: block; }'],
})
export class JsonFieldComponent {
  readonly value = input<any>();
  readonly minRows = input(3);
  readonly maxRows = input(16);
  readonly placeholder = input('');
  readonly autoApply = input(false);
  readonly testId = input<string>('');
  readonly valueChange = output<any>();

  readonly text = signal('');
  readonly error = signal<string | null>(null);
  readonly dirty = signal(false);

  constructor() {
    effect(() => {
      const value = this.value();
      // do not overwrite text the user is editing
      if (!this.dirty()) {
        this.text.set(value === undefined ? '' : toJson(value));
        this.error.set(null);
      }
    });
  }

  onInput(text: string): void {
    this.text.set(text);
    this.dirty.set(true);
    this.error.set(parseJson(text).error ?? null);
  }

  apply(): void {
    if (!this.dirty()) {
      return;
    }
    const { value, error } = parseJson(this.text());
    if (error) {
      this.error.set(error);
      return;
    }
    this.dirty.set(false);
    this.valueChange.emit(value);
  }

  reset(): void {
    this.dirty.set(false);
    const value = this.value();
    this.text.set(value === undefined ? '' : toJson(value));
    this.error.set(null);
  }
}
