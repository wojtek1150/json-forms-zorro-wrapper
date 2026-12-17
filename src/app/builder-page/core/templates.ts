export interface FormTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  schema: Record<string, any>;
  uischema: Record<string, any>;
  config?: Record<string, any>;
}

export const FORM_TEMPLATES: FormTemplate[] = [
  {
    id: 'contact',
    name: 'Contact form',
    description: 'Columns, select, conditional field and required consent',
    icon: 'mail',
    schema: {
      type: 'object',
      properties: {
        firstName: { type: 'string', minLength: 2 },
        lastName: { type: 'string', minLength: 2 },
        email: { type: 'string', format: 'email' },
        contactType: { type: 'string', enum: ['Private', 'Business'] },
        company: { type: 'string' },
        subject: {
          type: 'string',
          oneOf: [
            { const: 'offer', title: 'Request an offer' },
            { const: 'support', title: 'Technical support' },
            { const: 'other', title: 'Other' },
          ],
        },
        message: { type: 'string', minLength: 10, maxLength: 1000 },
        consent: { type: 'boolean' },
      },
      required: ['firstName', 'lastName', 'email', 'message', 'consent'],
    },
    uischema: {
      type: 'VerticalLayout',
      label: 'Contact us',
      description: 'We will get back to you within 24 hours.',
      options: { submitLabel: 'Send message' },
      elements: [
        {
          type: 'HorizontalLayout',
          elements: [
            { type: 'Control', scope: '#/properties/firstName', label: 'First name', placeholder: 'John' },
            { type: 'Control', scope: '#/properties/lastName', label: 'Last name', placeholder: 'Doe' },
          ],
        },
        { type: 'Control', scope: '#/properties/email', label: 'Email', placeholder: 'name@example.com', labelIcon: 'mail' },
        { type: 'Control', scope: '#/properties/contactType', label: 'I am contacting as', options: { format: 'radio-button' } },
        {
          type: 'Control',
          scope: '#/properties/company',
          label: 'Company name',
          rule: { effect: 'SHOW', condition: { scope: '#/properties/contactType', schema: { const: 'Business' } }, required: true },
        },
        { type: 'Control', scope: '#/properties/subject', label: 'Subject', placeholder: 'Choose subject' },
        { type: 'Control', scope: '#/properties/message', label: 'Message', options: { multi: true, minRows: 4, maxRows: 8 } },
        { type: 'Control', scope: '#/properties/consent', label: 'I accept the terms and privacy policy' },
      ],
    },
    config: { showRequiredAsterisk: true },
  },
  {
    id: 'wizard',
    name: 'Registration wizard',
    description: 'Stepper with 3 steps, dates, multiselect and rich text',
    icon: 'ordered-list',
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', format: 'email' },
        password: { type: 'string', minLength: 8 },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        birthDate: { type: 'string', format: 'date' },
        country: { type: 'string' },
        newsletter: { type: 'boolean' },
        interests: { type: 'array', uniqueItems: true, items: { type: 'string', enum: ['Angular', 'React', 'Vue', 'Svelte'] } },
        about: { type: 'string' },
      },
      required: ['email', 'password', 'firstName', 'lastName'],
    },
    uischema: {
      type: 'VerticalLayout',
      elements: [
        {
          type: 'Categorization',
          options: {
            variant: 'stepper',
            showNavButtons: true,
            stepperDirection: 'horizontal',
            nextLabel: 'Next',
            previousLabel: 'Back',
            submitLabel: 'Create account',
          },
          elements: [
            {
              type: 'Category',
              label: 'Account',
              elements: [
                { type: 'Control', scope: '#/properties/email', label: 'Email' },
                { type: 'Control', scope: '#/properties/password', label: 'Password', options: { format: 'password' } },
              ],
            },
            {
              type: 'Category',
              label: 'Profile',
              elements: [
                {
                  type: 'HorizontalLayout',
                  elements: [
                    { type: 'Control', scope: '#/properties/firstName', label: 'First name' },
                    { type: 'Control', scope: '#/properties/lastName', label: 'Last name' },
                  ],
                },
                {
                  type: 'Control',
                  scope: '#/properties/birthDate',
                  label: 'Birth date',
                  options: { dateFormat: 'yyyy-MM-dd', saveFormat: 'yyyy-MM-dd' },
                },
                {
                  type: 'Control',
                  scope: '#/properties/country',
                  label: 'Country',
                  options: {
                    format: 'country-iso',
                    isoKey: 'Iso',
                    countriesList: [
                      { country: 'Poland', iso: 'PL' },
                      { country: 'Germany', iso: 'DE' },
                      { country: 'United Kingdom', iso: 'GB' },
                    ],
                  },
                },
              ],
            },
            {
              type: 'Category',
              label: 'Preferences',
              elements: [
                { type: 'Control', scope: '#/properties/newsletter', label: 'Subscribe to newsletter', options: { toggle: true } },
                {
                  type: 'Control',
                  scope: '#/properties/interests',
                  label: 'Interests',
                  options: { format: 'multiselect' },
                  rule: { effect: 'SHOW', condition: { scope: '#/properties/newsletter', schema: { const: true } } },
                },
                { type: 'Control', scope: '#/properties/about', label: 'About you', options: { wysiwyg: true } },
              ],
            },
          ],
        },
      ],
    },
    config: { showRequiredAsterisk: true },
  },
  {
    id: 'order',
    name: 'Order with items',
    description: 'Tabs, card, repeater (array of objects) and date range',
    icon: 'shopping-cart',
    schema: {
      type: 'object',
      properties: {
        customer: { type: 'string' },
        priority: { type: 'string', enum: ['Low', 'Normal', 'High'] },
        items: {
          type: 'array',
          minItems: 1,
          items: {
            type: 'object',
            properties: {
              product: { type: 'string' },
              quantity: { type: 'integer', minimum: 1 },
              price: { type: 'number', minimum: 0 },
            },
            required: ['product', 'quantity'],
          },
        },
        deliveryWindow: { type: 'array', items: { type: 'string' } },
        express: { type: 'boolean' },
        notes: { type: 'string' },
      },
      required: ['customer'],
    },
    uischema: {
      type: 'VerticalLayout',
      options: { submitLabel: 'Place order', cancelLabel: 'Cancel' },
      elements: [
        {
          type: 'Categorization',
          elements: [
            {
              type: 'Category',
              label: 'Order',
              elements: [
                {
                  type: 'CardGroup',
                  label: 'Customer',
                  elements: [
                    { type: 'Control', scope: '#/properties/customer', label: 'Customer name' },
                    { type: 'Control', scope: '#/properties/priority', label: 'Priority', options: { format: 'radio' } },
                  ],
                },
                {
                  type: 'Control',
                  scope: '#/properties/items',
                  label: 'Order items',
                  options: {
                    detail: {
                      type: 'VerticalLayout',
                      elements: [
                        {
                          type: 'HorizontalLayout',
                          elements: [
                            { type: 'Control', scope: '#/properties/product', label: 'Product' },
                            { type: 'Control', scope: '#/properties/quantity', label: 'Qty' },
                            { type: 'Control', scope: '#/properties/price', label: 'Price' },
                          ],
                        },
                      ],
                    },
                  },
                },
              ],
            },
            {
              type: 'Category',
              label: 'Delivery',
              elements: [
                {
                  type: 'Control',
                  scope: '#/properties/deliveryWindow',
                  label: 'Delivery window',
                  options: { format: 'dateRange', dateFormat: 'yyyy-MM-dd' },
                },
                { type: 'Control', scope: '#/properties/express', label: 'Express delivery', options: { toggle: true } },
                {
                  type: 'Control',
                  scope: '#/properties/notes',
                  label: 'Notes for courier',
                  options: { multi: true },
                  messageBox: { type: 'info', content: 'Notes are visible to the courier.' },
                },
              ],
            },
          ],
        },
      ],
    },
  },
];
