import { ChangeDetectionStrategy, ChangeDetectorRef, Component } from '@angular/core';
import { DescriptionRenderer, JsonFormsAngularService, JsonFormsControl } from '../jsonForms';
import { Actions, and, isBooleanControl, optionIs, RankedTester, rankWith } from '../core';
import { NzSwitchComponent } from 'ng-zorro-antd/switch';
import { NzAlertComponent } from 'ng-zorro-antd/alert';
import { ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'ToggleControlRenderer',
  template: `
    <DescriptionRenderer [uiSchema]="uischema" [scopedSchema]="scopedSchema"></DescriptionRenderer>
    <label class="switch" [class]="additionalClasses">
      <nz-switch [id]="id" [formControl]="form" [nzDisabled]="!isEnabled" (ngModelChange)="onChange($event)"></nz-switch>
      @if (label) {
        <span>{{ label }}</span>
      }
    </label>
    @if (uischema.messageBox && form.dirty) {
      <nz-alert
        class="message-box"
        [nzType]="uischema.messageBox.type"
        [nzMessage]="uischema.messageBox.title"
        [nzDescription]="uischema.messageBox.content"
        [nzShowIcon]="true"
      />
    }
  `,
  styles: [
    `
      .switch {
        align-items: center;
        cursor: pointer;
        display: flex;
        margin-bottom: 10px;
      }

      .switch span {
        padding-left: 8px;
      }

      .hidden {
        display: none;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DescriptionRenderer, NzSwitchComponent, ReactiveFormsModule, NzAlertComponent],
})
export class ToggleControlRenderer extends JsonFormsControl {
  // label is rendered as plain text - keep the "*" suffix from config.showRequiredAsterisk
  protected override readonly hasRequiredMarker = false;

  private selectedState: boolean;

  constructor(jsonformsService: JsonFormsAngularService, changeDetectorRef: ChangeDetectorRef) {
    super(jsonformsService, changeDetectorRef);
  }

  override getEventValue = (event: any) => event;

  override onChange(state: boolean) {
    if (this.selectedState !== state) {
      this.selectedState = state;
      this.jsonFormsService.updateCore(Actions.update(this.propsPath, () => state));
      this.triggerValidation();
    }
  }
}

export const ToggleControlRendererTester: RankedTester = rankWith(3, and(isBooleanControl, optionIs('toggle', true)));
