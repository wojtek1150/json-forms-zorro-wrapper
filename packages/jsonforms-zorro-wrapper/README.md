# JsonForms for ng-zorro

[![npm](https://img.shields.io/npm/v/@wojtek1150/jsonforms-zorro-wrapper)](https://www.npmjs.com/package/@wojtek1150/jsonforms-zorro-wrapper)
[![license](https://img.shields.io/npm/l/@wojtek1150/jsonforms-zorro-wrapper)](https://github.com/wojtek1150/json-forms-zorro-wrapper/blob/master/LICENCE)

Dynamic Angular forms described with JSON: [JSON Schema](https://json-schema.org) defines the data and validation, a UI schema defines the layout, and the
form is rendered with [NG-ZORRO](https://ng.ant.design) components. Based on the [JSON Forms](https://jsonforms.io) core.

**[Demo](https://wojtek1150.github.io/json-forms-zorro-wrapper/demo)** ·
**[Docs](https://wojtek1150.github.io/json-forms-zorro-wrapper/docs)** ·
**[Playground](https://wojtek1150.github.io/json-forms-zorro-wrapper/playground)** ·
**[Form builder](https://wojtek1150.github.io/json-forms-zorro-wrapper/builder)** ·
**[Releases](https://github.com/wojtek1150/json-forms-zorro-wrapper/releases)**

## Features

- 20+ renderers: text, textarea, number, slider, checkbox, toggle, date, date range, select, radio, multiselect, checkbox group, rich text (Quill),
  mention, image upload, Google Places autocomplete, country with ISO code, repeaters (arrays of objects)
- layouts: vertical, horizontal (columns), group, card, tabs and stepper (wizard)
- validation with AJV, custom error messages, warning hints, message boxes
- conditional rules: show / hide / enable / disable elements based on other fields
- submit / cancel buttons, loading state and skeleton
- visual [form builder](#form-builder) that exports ready to use schemas

## Requirements

The library major version follows Angular. Version `21.x` requires:

| Package                                                              | Version              |
| -------------------------------------------------------------------- | -------------------- |
| `@angular/core`, `common`, `forms`, `animations`, `platform-browser` | `^21.0.0`            |
| `ng-zorro-antd`                                                      | `^21.0.0`            |
| `ngx-quill` / `quill`                                                | `^30.0.0` / `2.0.2`  |
| `ajv` / `ajv-formats`                                                | `^8.17.1` / `^3.0.1` |
| `lodash-es`                                                          | `^4.17`              |

They are peer dependencies and are installed automatically by npm 7+. With `legacy-peer-deps=true` add them to your `package.json` manually.

## Installation

```bash
npm install @wojtek1150/jsonforms-zorro-wrapper
```

### Styles

Add the ng-zorro theme (and Quill styles if you use the rich text control) in `angular.json`:

```json
"styles": [
  "node_modules/ng-zorro-antd/ng-zorro-antd.min.css",
  "node_modules/quill/dist/quill.core.css",
  "node_modules/quill/dist/quill.snow.css",
  "src/styles.scss"
]
```

### Providers

```typescript
import { ApplicationConfig } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { en_US, NZ_I18N } from 'ng-zorro-antd/i18n';
import { JZW_GOOGLE_PLACES_API_KEY } from '@wojtek1150/jsonforms-zorro-wrapper';

export const appConfig: ApplicationConfig = {
  providers: [
    provideAnimations(),
    provideHttpClient(), // used by the image upload renderer
    { provide: NZ_I18N, useValue: en_US }, // required by date pickers
    { provide: JZW_GOOGLE_PLACES_API_KEY, useValue: 'YOUR_API_KEY' }, // only for the Google Places renderer
  ],
};
```

## Usage

```typescript
import { Component } from '@angular/core';
import { JsonFormsZorroModule, JsonSchema, ngZorroRenderers } from '@wojtek1150/jsonforms-zorro-wrapper';

@Component({
  selector: 'app-contact-form',
  imports: [JsonFormsZorroModule],
  template: ` <jsonforms [schema]="schema" [uischema]="uischema" [renderers]="renderers" [(data)]="data" (submitted)="save($event)"></jsonforms> `,
})
export class ContactFormComponent {
  readonly renderers = ngZorroRenderers;
  data = {};

  readonly schema: JsonSchema = {
    type: 'object',
    properties: {
      name: { type: 'string', minLength: 2 },
      email: { type: 'string', format: 'email' },
      topic: { type: 'string', enum: ['Sales', 'Support'] },
      message: { type: 'string' },
    },
    required: ['name', 'email'],
  };

  readonly uischema = {
    type: 'VerticalLayout',
    options: { submitLabel: 'Send' },
    elements: [
      {
        type: 'HorizontalLayout',
        elements: [
          { type: 'Control', scope: '#/properties/name', label: 'Name' },
          { type: 'Control', scope: '#/properties/email', label: 'Email' },
        ],
      },
      { type: 'Control', scope: '#/properties/topic', label: 'Topic', options: { format: 'radio-button' } },
      { type: 'Control', scope: '#/properties/message', label: 'Message', options: { multi: true } },
    ],
  };

  save(data: unknown): void {
    console.log(data);
  }
}
```

`JsonFormsZorroModule` works both in standalone components (`imports: [...]`) and in `NgModule`s.

### `<jsonforms>` API

| Input                      | Type                                                       | Description                                             |
| -------------------------- | ---------------------------------------------------------- | ------------------------------------------------------- |
| `schema`                   | `JsonSchema`                                               | Data structure and validation rules                     |
| `uischema`                 | `JFZElement`                                               | Layout and controls; generated from the schema if empty |
| `renderers`                | `JsonFormsRendererRegistryEntry[]`                         | Use `ngZorroRenderers` (you can append your own)        |
| `data`                     | `any`                                                      | Form data, supports `[(data)]`                          |
| `config`                   | `Config`                                                   | Global options, see below                               |
| `readonly`                 | `boolean`                                                  | Renders the whole form disabled                         |
| `validationMode`           | `'ValidateAndShow' \| 'ValidateAndHide' \| 'NoValidation'` | Default `ValidateAndShow`                               |
| `additionalErrors`         | `ErrorObject[]`                                            | Extra (e.g. backend) errors shown next to controls      |
| `submitLoading`            | `boolean`                                                  | Loading state of the submit button                      |
| `loadingSkeleton`          | `boolean`                                                  | Shows skeleton instead of controls                      |
| `initStepIndex`            | `number`                                                   | Initial step of a stepper                               |
| `ajv`, `i18n`, `uischemas` | -                                                          | Custom AJV instance, translations, detail UI schemas    |

| Output        | Payload                       | Description                       |
| ------------- | ----------------------------- | --------------------------------- |
| `dataChange`  | `any`                         | Emitted on every change           |
| `errors`      | `ErrorObject[]`               | Current validation errors         |
| `submitted`   | `any`                         | Submit button clicked (form data) |
| `canceled`    | `void`                        | Cancel button clicked             |
| `stepChanged` | `{ step: number; data: any }` | Stepper step changed              |

### Config

| Key                             | Description                                                              |
| ------------------------------- | ------------------------------------------------------------------------ |
| `showRequiredAsterisk`          | Marks required fields with `*`                                           |
| `hideColon`                     | Hides the colon after labels                                             |
| `trim`, `restrict`              | JSON Forms core options                                                  |
| `selectExternalDictionary`      | Options for selects using `options.dictionaryKey`                        |
| `multiselectExternalDictionary` | Options for multiselects using `options.dictionaryKey`                   |
| `mentionDictionary`             | Users for the mention control (`options.mentionKey`)                     |
| `fieldsWithWarningHint`         | `{ [path]: message }` - warning hints displayed under controls           |
| `disabledDateFn`                | `{ [key]: (date) => boolean }` referenced by `options.disabledDateFnKey` |
| `disabledTimeFn`                | `{ [key]: DisabledTimeFn }` referenced by `options.disabledTimeFnKey`    |

## Renderers

A renderer is picked from the property schema and the control `options`:

| Control                                                                                                | Schema                                     | UI schema `options`                            |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------ | ---------------------------------------------- |
| [Text](https://wojtek1150.github.io/json-forms-zorro-wrapper/docs/textfield)                           | `type: string`                             | `format` sets the input type (e.g. `password`) |
| [Textarea](https://wojtek1150.github.io/json-forms-zorro-wrapper/docs/textfield)                       | `type: string`                             | `multi: true`, `minRows`, `maxRows`            |
| [Number](https://wojtek1150.github.io/json-forms-zorro-wrapper/docs/number)                            | `type: number \| integer`                  | -                                              |
| [Slider](https://wojtek1150.github.io/json-forms-zorro-wrapper/docs/slider)                            | `type: number`, `minimum`, `maximum`       | `slider: true`                                 |
| [Checkbox / Toggle](https://wojtek1150.github.io/json-forms-zorro-wrapper/docs/toggle)                 | `type: boolean`                            | `toggle: true` for a switch                    |
| [Date](https://wojtek1150.github.io/json-forms-zorro-wrapper/docs/date)                                | `format: date`                             | `dateFormat`, `saveFormat`, `showTime`…        |
| [Date range](https://wojtek1150.github.io/json-forms-zorro-wrapper/docs/date-range)                    | `type: array`                              | `format: 'dateRange'`                          |
| [Select](https://wojtek1150.github.io/json-forms-zorro-wrapper/docs/select)                            | `enum` or `oneOf`                          | `dictionaryKey`, `labelKey`                    |
| [Radio](https://wojtek1150.github.io/json-forms-zorro-wrapper/docs/radio)                              | `enum` (radio buttons also `oneOf`)        | `format: 'radio'` / `'radio-button'`           |
| [Multiselect / Checkbox group](https://wojtek1150.github.io/json-forms-zorro-wrapper/docs/multiselect) | `type: array`, `uniqueItems`, `items.enum` | `format: 'multiselect'` (none = checkboxes)    |
| [Rich text](https://wojtek1150.github.io/json-forms-zorro-wrapper/docs/wysiwyg)                        | `type: string`                             | `wysiwyg: true`, `toolbar`, `formats`          |
| [Mention](https://wojtek1150.github.io/json-forms-zorro-wrapper/docs/mention)                          | `type: array`                              | `format: 'mention'`, `mentionKey`              |
| [Image](https://wojtek1150.github.io/json-forms-zorro-wrapper/docs/image)                              | `type: string`                             | `format: 'image'`, `uploadUrl`, `deleteUrl`    |
| [Google Places](https://wojtek1150.github.io/json-forms-zorro-wrapper/docs/google-places)              | `type: string`                             | `format: 'google-places'`                      |
| [Country with ISO](https://wojtek1150.github.io/json-forms-zorro-wrapper/docs/country-iso)             | `type: string`                             | `format: 'country-iso'`, `countriesList`       |
| Repeater (array of objects)                                                                            | `type: array`, `items.type: object`        | `detail` - UI schema of a single item          |

Every control also accepts `label` (empty string hides it), `description`, `placeholder`, `labelIcon`, `messageBox`, `rule` and the options
`readonly`, `html` and `showValidationStatus`. See [Schema docs](https://wojtek1150.github.io/json-forms-zorro-wrapper/docs/schema).

### Layouts

`VerticalLayout`, `HorizontalLayout`, `Group`, `CardGroup`, `Categorization` with `Category` children (tabs) and `Categorization` with
`options.variant: 'stepper'` (wizard with `showNavButtons`, `nextLabel`, `previousLabel`, `submitLabel`). Layouts accept `options.submitLabel` /
`options.cancelLabel` to render form buttons.

### Rules

```json
{
  "type": "Control",
  "scope": "#/properties/company",
  "rule": {
    "effect": "SHOW",
    "condition": { "scope": "#/properties/type", "schema": { "const": "Business" } },
    "required": true
  }
}
```

Effects: `SHOW`, `HIDE`, `ENABLE`, `DISABLE`. Conditions can be combined with `{ "type": "AND" | "OR", "conditions": [...] }`.

### Image upload

The image renderer uploads through `JFZImageRendererService` (`POST uploadUrl` with `files` form field, expects `{ url }`). Provide your own
implementation to change it:

```typescript
providers: [{ provide: JFZImageRendererService, useClass: MyImageUploadService }];
```

## Form builder

Build forms visually at **[wojtek1150.github.io/json-forms-zorro-wrapper/builder](https://wojtek1150.github.io/json-forms-zorro-wrapper/builder)**:

- drag & drop controls and layouts (groups, cards, columns, tabs, stepper, repeaters) - every element starts with working defaults
- edit labels, property names, validation, renderer options, conditional rules or raw JSON, with a live preview
- export `schema.json`, `uischema.json`, `config.json`, `data.json`, a `form.json` bundle or a ready Angular component
- import a bundle (or any schema + UI schema) to keep editing an existing form; work is auto-saved in the browser

## Development

```bash
npm install
npm start               # demo, docs, playground and builder on http://localhost:4200
npm run build:package   # builds the library into dist/jsonforms-zorro-wrapper
npm test                # unit tests
npm run prettierCheck   # formatting
npm run build           # builds the showcase site into docs/
```

The library lives in `packages/jsonforms-zorro-wrapper`, the showcase app in `src/app`. GitHub Pages serves the committed `docs/` folder, so run
`npm run build` and commit `docs/` to publish site changes.

## License

[MIT](https://github.com/wojtek1150/json-forms-zorro-wrapper/blob/master/LICENCE) © Wojciech Parys
