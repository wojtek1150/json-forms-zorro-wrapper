import { Actions, computeLabel, JsonFormsState, JsonSchema, OwnPropsOfControl, removeId, StatePropsOfControl } from '../core';
import { ChangeDetectorRef, Directive, Input, OnDestroy, OnInit, signal } from '@angular/core';
import { AbstractControl, FormControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';

import { JsonFormsBaseRenderer } from './base.renderer';
import { JsonFormsAngularService } from './jsonforms.service';
import { merge } from 'lodash-es';
import { JFZControlElement, UiSchemaControlBaseOptions } from '../models/uischema';
import { Config } from '../models/config';

@Directive({})
export abstract class JsonFormsAbstractControl<
  Props extends StatePropsOfControl,
  ControlOptions extends UiSchemaControlBaseOptions = UiSchemaControlBaseOptions,
>
  extends JsonFormsBaseRenderer<JFZControlElement<ControlOptions>>
  implements OnInit, OnDestroy
{
  @Input() id: string;
  @Input() disabled: boolean;
  @Input() visible: boolean;

  warningHint = signal<string | null>(null);

  form: FormControl;
  data: any;
  label: string;
  placeholder: string;
  required: boolean;
  /**
   * True when the renderer marks required fields itself (nz-form-label with nzRequired).
   * Then `config.showRequiredAsterisk` must not append another "*" to the label text.
   */
  protected readonly hasRequiredMarker: boolean = true;
  hideColonInLabel: boolean;
  showValidationStatus: boolean;
  description: string;
  error: string | null;
  errorKeys: string[];
  scopedSchema: JsonSchema;
  rootSchema: JsonSchema;
  isEnabled: boolean;
  hidden: boolean;
  propsPath: string;
  config: Config;
  instancePath: string;
  controlOptions: ControlOptions;

  readonly destroy$ = new Subject<void>();

  constructor(
    protected jsonFormsService: JsonFormsAngularService,
    protected changeDetectorRef: ChangeDetectorRef,
  ) {
    super();
    this.form = new FormControl(
      {
        value: null,
        disabled: true,
      },
      {
        updateOn: 'change',
        validators: this.validator(),
      },
    );
  }

  get labelIcon(): string | undefined {
    return this.uischema.labelIcon;
  }

  get errorStatus(): string {
    return this.warningHint() ? 'WARNING' : this.form.status;
  }

  get errorMessage(): string | null {
    const errorMessageSchema = this.scopedSchema['errorMessage'];
    if (errorMessageSchema) {
      if (typeof errorMessageSchema === 'string') {
        return errorMessageSchema;
      }
      if (typeof errorMessageSchema === 'object') {
        return this.errorKeys.map(key => errorMessageSchema[key]).join('\n');
      }
    }
    return this.error;
  }

  getEventValue = (event: any) => event.value;

  onChange(ev: any) {
    this.jsonFormsService.updateCore(Actions.update(this.propsPath, () => this.getEventValue(ev)));
    this.triggerValidation();
  }

  shouldShowUnfocusedDescription(): boolean {
    const config = this.jsonFormsService.getState().jsonforms.config;
    const appliedUiSchemaOptions = merge({}, config, this.uischema.options);
    return !!appliedUiSchemaOptions.showUnfocusedDescription;
  }

  ngOnInit() {
    this.jsonFormsService.$state.pipe(takeUntil(this.destroy$)).subscribe({
      next: (state: JsonFormsState) => {
        const props = this.mapToProps(state);
        const { data, enabled, errors, label, required, schema, rootSchema, visible, path, config, errorKeys } = props;
        this.label = computeLabel(label, required, this.hasRequiredMarker || !config?.showRequiredAsterisk);
        this.config = config;
        this.data = data;
        this.error = errors;
        this.errorKeys = errorKeys || [];
        this.isEnabled = enabled;
        this.hideColonInLabel = !!config.hideColon;
        this.isEnabled ? this.form.enable() : this.form.disable();
        this.hidden = !visible;
        this.scopedSchema = schema;
        this.rootSchema = rootSchema;
        this.instancePath = '/' + path.replace('.', '/');
        this.description = this.scopedSchema !== undefined ? this.scopedSchema.description : this.uischema.description || '';
        this.controlOptions = this.uischema.options || ({} as ControlOptions);
        this.id = props.id;
        this.required = required;
        if (this.form.value !== data) {
          this.setFormValue(data);
        }
        this.propsPath = path;
        this.mapAdditionalProps(props);
      },
    });
    this.jsonFormsService.$submitState.pipe(takeUntil(this.destroy$)).subscribe(value => value && this.triggerValidation());
  }

  setFormValue(value: any) {
    this.form.setValue(value);
  }

  validator(): ValidatorFn {
    return (c: AbstractControl): ValidationErrors | null => (c.touched && this.error ? { error: this.error } : null);
  }

  mapAdditionalProps(_: Props) {
    this.warningHint.set(this.config.fieldsWithWarningHint?.[this.propsPath] ? this.config.fieldsWithWarningHint[this.propsPath] : null);

    this.placeholder = this.uischema.placeholder || '';
    this.showValidationStatus = !!this.uischema.options?.showValidationStatus;
    this.changeDetectorRef.markForCheck();
    // do nothing by default
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();

    removeId(this.id);
  }

  triggerValidation() {
    this.form.markAsTouched();
    this.form.updateValueAndValidity();
    this.changeDetectorRef.markForCheck();
  }

  protected override getOwnProps(): OwnPropsOfControl {
    const props: OwnPropsOfControl = {
      uischema: this.uischema,
      schema: this.schema,
      path: this.path,
      id: this.id,
    };
    if (this.disabled !== undefined) {
      props.enabled = !this.disabled;
    }
    if (this.visible !== undefined) {
      props.visible = this.visible;
    }
    return props;
  }

  protected abstract mapToProps(state: JsonFormsState): Props;
}
