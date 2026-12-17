# JsonForms based on ng-zorro

### Demo

[https://wojtek1150.github.io/json-forms-zorro-wrapper/](https://wojtek1150.github.io/json-forms-zorro-wrapper/)

## Form builder

Build forms visually at [https://wojtek1150.github.io/json-forms-zorro-wrapper/builder](https://wojtek1150.github.io/json-forms-zorro-wrapper/builder):

- drag & drop controls and layouts (groups, cards, columns, tabs, stepper, repeaters) - every element starts with sensible defaults
- edit labels, property names, validation, renderer options, conditional rules (SHOW / HIDE / ENABLE / DISABLE) or raw JSON
- live preview with data and validation errors
- export `schema.json`, `uischema.json`, `config.json`, `data.json`, a `form.json` bundle or a ready Angular component
- import a bundle (or any schema + UI schema) to keep editing an existing form; work is auto-saved in the browser

## Documentation

See documentation at [Plugion homepage](https://wojtek1150.github.io/json-forms-zorro-wrapper/docs)
For JsonSchema documentation check [jsonforms core package](https://jsonforms.io)
For UI docs, see the documentation on [ngzorro website](https://ng.ant.design/docs/introduce/en).

## Requirements

This plugin requires the following dependencies:

```
"angular": "^17",
"ng-zorro-antd": "^17",
"ngx-quill": "^25"
```

They should be installed automatically as they are peer dependencies. However, if for some reason you are using `legacy-peer-deps = true` you need to add them to the package.json manually

## Installation

```
npm install @wojtek1150/jsonforms-zorro-wrapper
```

## Usage

Simply import JsonFormsZorroModule into your project

```typescript
import { JsonFormsZorroModule } from '@wojtek1150/jsonforms-zorro-wrapper';

@NgModule({
  imports: [JsonFormsZorroModule],
})
```

If you are using DateField, remember to add your locale for ng-zorro as module providers, for example:

```
import { en_US, NZ_I18N } from 'ng-zorro-antd/i18n';

@NgModule({
  providers: [{ provide: NZ_I18N, useValue: en_US }],
  imports: [JsonFormsZorroModule],
})
```
