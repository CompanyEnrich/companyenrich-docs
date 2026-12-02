import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Builds the Postman collection for the CompanyEnrich public workspace from
// openapi/v2.json. The specification has no request examples, so the values in
// `examples` below fill each request. Run `npm run build:postman` after a
// specification refresh. The script fails when an operation has no entry, an
// entry has no operation, or an example does not fit the request schema.
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const spec = JSON.parse(await readFile('openapi/v2.json', 'utf8'));
const output = 'postman/companyenrich-api.postman_collection.json';
const docs = 'https://docs.companyenrich.com';
const errors = [];

const variables = [
  { key: 'baseUrl', value: spec.servers[0].url, description: 'The API base URL.' },
  { key: 'apiToken', value: '', description: 'Your API token, from https://app.companyenrich.com/access-keys.' },
  {
    key: 'companyId',
    value: '3f2b8c1e-6a4d-4f7a-9b21-0c5d8e7f1a23',
    description: 'A company `id` from an enrichment or search response. The default is a placeholder.',
  },
  {
    key: 'personId',
    value: '9000000000001',
    description: 'A person `id` from a people search response. The default is a placeholder.',
  },
  {
    key: 'batchId',
    value: '0b9f6f0e-2a53-4a43-9c69-1f2f7b8a1c11',
    description: 'The `id` of a bulk enrichment or search export. The default is a placeholder.',
  },
];

const description = `Company and people data for enrichment, search, and lead generation. This collection has every endpoint of the CompanyEnrich API v2, each with an example request you can send.

## Get started

1. Fork this collection into your own workspace.
2. Create an API token at [app.companyenrich.com/access-keys](https://app.companyenrich.com/access-keys).
3. Open the collection's **Variables** tab and set \`apiToken\` to your token. Every request sends it as a bearer token.
4. Send **User > Get current user information**. It is free and returns your credit balance.

## Credits

Requests in this collection are real API calls, and most of them consume credits. Each request's description states what it costs. Count, preview, and geo requests do not consume credits. Optional parameters that add to the cost, such as \`expand\`, are switched off until you enable them.

## Variables

| Variable | Value |
| --- | --- |
| \`baseUrl\` | \`${spec.servers[0].url}\` |
| \`apiToken\` | Your API token |
| \`companyId\` | A company \`id\` from an enrichment or search response |
| \`personId\` | A person \`id\` from a people search response |
| \`batchId\` | The \`id\` of a bulk enrichment or search export |

The default IDs are placeholders. Replace them with IDs from your own responses.

## Documentation

- [Quickstart](${docs}/quickstart)
- [API reference](${docs}/api-reference/v2/overview)
- [OpenAPI specification](${spec.servers[0].url}/openapi/v2.json)`;

// One entry per operation. `query` holds the query parameters that are sent,
// `off` holds sample values for optional ones that start disabled, and
// `variants` adds extra requests for the same operation.
const icp = { country: 'US', categories: 'saas', employees: ['51-200', '201-500'] };
const domains = ['stripe.com', 'adyen.com', 'notion.com'];
const results = { path: { id: '{{batchId}}' }, off: { format: 'ndjson', sig: '' } };

const examples = {
  'GET /v2/companies/{companyId}': { path: { companyId: '{{companyId}}' }, off: { expand: ['workforce'] } },
  'GET /v2/companies/enrich': {
    query: { domain: 'stripe.com' },
    off: { expand: ['technologies', 'workforce'], waitForEnrichment: false },
  },
  'POST /v2/companies/enrich': {
    body: { name: 'Stripe', linkedinUrl: 'https://www.linkedin.com/company/stripe' },
  },
  'POST /v2/companies/enrich/batch': { body: { domains } },
  'GET /v2/companies/autocomplete': { query: { query: 'strip' } },
  'GET /v2/companies/workforce': { query: { domain: 'stripe.com' }, off: { id: '{{companyId}}', cursor: '' } },
  'POST /v2/companies/enrich/bulk': { body: { domains } },
  'GET /v2/companies/enrich/bulk/{id}/results': results,
  'POST /v2/companies/search': {
    body: { filter: icp, pageSize: 10 },
    variants: [
      {
        name: 'Search companies with a natural-language query',
        body: { semantic: { query: 'AI tools for hospitals' }, pageSize: 10 },
      },
      { name: 'Find similar companies', body: { lookalike: { domains: ['stripe.com'] }, pageSize: 10 } },
    ],
  },
  'POST /v2/companies/search/count': { body: { filter: icp } },
  'POST /v2/companies/search/preview': {
    body: {
      lookalike: { domains: ['stripe.com', 'adyen.com', 'checkout.com'] },
      filter: { country: ['US', 'CA'], employees: ['51-200', '201-500'] },
    },
  },
  'POST /v2/companies/search/export': { body: { limit: 100, filter: icp } },
  'GET /v2/companies/search/export/{id}/results': results,
  'POST /v2/people/search': {
    body: { filter: { domain: 'stripe.com', seniority: ['vp', 'c-suite'] }, pageSize: 10 },
  },
  'POST /v2/people/search/count': {
    body: { filter: { seniority: 'director', department: 'marketing', country: 'GB' } },
  },
  'POST /v2/people/search/preview': {
    body: { filter: { seniority: 'director', department: 'marketing', country: 'GB' } },
  },
  'POST /v2/people/search/export': {
    body: { limit: 100, filter: { domain: 'stripe.com', seniority: ['vp', 'c-suite'] } },
  },
  'GET /v2/people/search/export/{id}/results': results,
  'GET /v2/people/{personId}': { path: { personId: '{{personId}}' }, off: { expand: ['company'] } },
  'POST /v2/people/enrich': { body: { email: 'jane.doe@acme-analytics.example' } },
  'GET /v2/people/{personId}/email': { path: { personId: '{{personId}}' }, off: { domain: 'stripe.com' } },
  'GET /v2/batches': { query: { pageSize: 10 }, off: { kind: 'company-enrichment', cursor: '' } },
  'GET /v2/batches/{id}': { path: { id: '{{batchId}}' } },
  'POST /v2/batches/{id}/cancel': { path: { id: '{{batchId}}' } },
  'GET /v2/batches/{id}/results': { path: { id: '{{batchId}}' }, off: { sig: '' } },
  'GET /v2/geo/regions': {},
  'GET /v2/geo/countries/{countryCode}': { path: { countryCode: 'US' } },
  'POST /v2/geo/countries': { body: { query: 'united' } },
  'POST /v2/geo/states': { body: { query: 'california', countryCodes: ['US'] } },
  'POST /v2/geo/cities': { body: { query: 'san francisco', countryCodes: ['US'] } },
  'GET /v2/industries': {},
  'GET /v2/keywords/autocomplete': { query: { query: 'fintech' } },
  'GET /v2/technologies/autocomplete': { query: { query: 'shopi' } },
  'GET /v2/positions/autocomplete': { query: { query: 'sales' } },
  'GET /v2/me': {},
};

// --- Schema check -----------------------------------------------------------

function deref(node) {
  while (node?.$ref) node = node.$ref.slice(2).split('/').reduce((value, key) => value?.[key], spec);
  return node ?? {};
}

// Returns the reasons a value does not fit a schema. Postman variables such as
// {{batchId}} stand in for any value.
function mismatches(value, schema, at) {
  const node = deref(schema);
  if (typeof value === 'string' && /^\{\{\w+\}\}$/.test(value)) return [];
  const choices = node.oneOf ?? node.anyOf;
  if (choices) {
    const tried = choices.map((choice) => mismatches(value, choice, at));
    return tried.sort((a, b) => a.length - b.length)[0];
  }
  const found = (node.allOf ?? []).flatMap((part) => mismatches(value, part, at));
  if (node.enum && !node.enum.includes(value)) found.push(`${at}: ${JSON.stringify(value)} is not an allowed value`);
  const type = Array.isArray(value) ? 'array' : Number.isInteger(value) ? 'integer' : typeof value;
  if (node.type && node.type !== type && !(node.type === 'number' && type === 'integer')) {
    found.push(`${at}: expected ${node.type}, got ${type}`);
  } else if (type === 'array') {
    value.forEach((item, index) => found.push(...mismatches(item, node.items, `${at}[${index}]`)));
    if (value.length < (node.minItems ?? 0) || value.length > (node.maxItems ?? Infinity)) {
      found.push(`${at}: has ${value.length} items`);
    }
  } else if (type === 'object') {
    for (const name of node.required ?? []) if (!(name in value)) found.push(`${at}: ${name} is required`);
    for (const [name, child] of Object.entries(value)) {
      if (node.properties?.[name]) found.push(...mismatches(child, node.properties[name], `${at}.${name}`));
      else if (node.properties) found.push(`${at}: unknown property ${name}`);
    }
  }
  return found;
}

// --- Collection -------------------------------------------------------------

const referencePages = new Map();
for (const file of await readdir('api-reference/v2')) {
  const page = await readFile(`api-reference/v2/${file}`, 'utf8');
  const operation = page.match(/^openapi: "\/openapi\/v2\.json (\w+ \S+)"$/m)?.[1];
  if (operation) referencePages.set(operation, `${docs}/api-reference/v2/${file.replace(/\.mdx$/, '')}`);
}

function buildRequest(key, operation, example, name) {
  const [method, path] = key.split(' ');
  const parameters = (operation.parameters ?? []).map(deref);
  const known = { ...example.path, ...example.query, ...example.off };
  for (const parameter of Object.keys(known)) {
    const declared = parameters.find((candidate) => candidate.name === parameter);
    if (!declared) errors.push(`${key}: ${parameter} is not a parameter`);
    else if (known[parameter] !== '') errors.push(...mismatches(known[parameter], declared.schema, `${key} ${parameter}`));
  }

  const query = [];
  const variable = [];
  for (const parameter of parameters) {
    const text = parameter.description?.trim();
    if (parameter.in === 'path') {
      if (example.path?.[parameter.name] === undefined) errors.push(`${key}: no value for ${parameter.name}`);
      variable.push({ key: parameter.name, value: String(example.path?.[parameter.name]), description: text });
    } else if (parameter.in === 'query') {
      const sent = example.query?.[parameter.name] !== undefined;
      if (parameter.required && !sent) errors.push(`${key}: no value for ${parameter.name}`);
      for (const value of [known[parameter.name] ?? ''].flat()) {
        query.push({ key: parameter.name, value: String(value), description: text, ...(!sent && { disabled: true }) });
      }
    }
  }

  const schema = operation.requestBody?.content?.['application/json']?.schema;
  if (Boolean(schema) !== Boolean(example.body)) errors.push(`${key}: request body and example do not match`);
  if (schema && example.body) errors.push(...mismatches(example.body, schema, `${key} body`));

  const sentQuery = query.filter((entry) => !entry.disabled).map((entry) => `${entry.key}=${entry.value}`);
  const postmanPath = path.replace(/\{(\w+)\}/g, ':$1');
  const reference = referencePages.get(key);
  if (!reference) errors.push(`${key}: no API reference page`);
  return {
    name,
    request: {
      method,
      header: example.body ? [{ key: 'Content-Type', value: 'application/json' }] : [],
      ...(example.body && {
        body: { mode: 'raw', raw: JSON.stringify(example.body, null, 2), options: { raw: { language: 'json' } } },
      }),
      url: {
        raw: `{{baseUrl}}${postmanPath}${sentQuery.length ? `?${sentQuery.join('&')}` : ''}`,
        host: ['{{baseUrl}}'],
        path: postmanPath.slice(1).split('/'),
        ...(query.length && { query }),
        ...(variable.length && { variable }),
      },
      description: `${(operation.description ?? '').trim()}\n\n[API reference](${reference})`.trim(),
    },
    response: [],
  };
}

const folders = new Map(spec.tags.map((tag) => [tag.name, { name: tag.name, description: tag.description, item: [] }]));
const seen = new Set();
for (const [path, operations] of Object.entries(spec.paths)) {
  for (const [method, operation] of Object.entries(operations)) {
    const key = `${method.toUpperCase()} ${path}`;
    seen.add(key);
    const example = examples[key];
    const folder = folders.get(operation.tags?.[0]);
    if (!example || !folder) {
      errors.push(`${key}: ${example ? 'unknown tag' : 'no entry in examples'}`);
      continue;
    }
    folder.item.push(buildRequest(key, operation, example, operation.summary));
    for (const variant of example.variants ?? []) {
      folder.item.push(buildRequest(key, operation, { ...example, ...variant }, variant.name));
    }
  }
}
for (const key of Object.keys(examples)) if (!seen.has(key)) errors.push(`${key}: not in the specification`);

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

const collection = {
  info: {
    name: 'CompanyEnrich API',
    description,
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{apiToken}}', type: 'string' }] },
  variable: variables,
  item: [...folders.values()].filter((folder) => folder.item.length),
};
await mkdir('postman', { recursive: true });
await writeFile(output, `${JSON.stringify(collection, null, 2)}\n`);
const count = collection.item.reduce((total, folder) => total + folder.item.length, 0);
console.log(`Wrote ${output}: ${count} requests in ${collection.item.length} folders.`);
