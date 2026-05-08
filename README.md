# Greenhouse Vanilla JS

A lightweight vanilla JavaScript front-end for Greenhouse job boards.

## Features

* Fetches public Greenhouse job board data
* Renders job listings
* Renders job detail views
* Searches job titles
* Filters by location
* Supports configurable Greenhouse metadata filters and columns
* Preserves query-string filter state
* Preserves Greenhouse `gh_src` tracking values
* Supports custom or Greenhouse iframe job detail rendering
* Links application actions back to Greenhouse-hosted apply pages
* Includes an optional interactive demo for inspecting metadata fields

## Files

```text
index.html
	Interactive demo page.
	Accepts a board token, discovers metadata fields, and saves selected fields to localStorage.

barebones.html
	Minimal implementation example.
	Uses placeholder values such as YOUR_TOKEN and YOUR_META_FIELD_1.

greenhouse-jobs.js
	Reusable JavaScript class.
	Handles fetching, normalization, rendering, filtering, and job detail views.
```

## Quick start

Serve the files from a local web server:

```bash
python3 -m http.server 8080
```

Open:

```text
http://localhost:8080
```

Enter a Greenhouse board token. You can also pass the token in the URL:

```text
http://localhost:8080/?boardtoken=acme
```

When `boardtoken` is present, the demo resets the saved metadata selection, saves the new token to `localStorage`, and loads that board.

For a board URL like this:

```text
https://boards.greenhouse.io/acme
```

The board token is:

```text
acme
```

## Basic usage

Add a root element:

```html
<div id="grnhse_app"></div>
```

Include the script:

```html
<script src="greenhouse-jobs.js"></script>
```

Initialize the board:

```js
new GreenhouseJobs({
	boardToken: 'your-board-token',
	root: '#grnhse_app',
	jobsPath: '/jobs/',
	jobDetailRender: 'custom',
	metaFields: [
		{
			key: 'businessUnit',
			name: 'Business Unit',
			label: 'Business Unit',
			allLabel: 'All Business Units',
			param: 'm1'
		},
		{
			key: 'employmentType',
			name: 'Employment Type',
			label: 'Employment Type',
			allLabel: 'All Employment Types',
			param: 'm2'
		}
	]
}).init();
```

## Options

| Option            | Type      | Default         | Description                                                  |
| ----------------- | --------- | --------------- | ------------------------------------------------------------ |
| `boardToken`      | `string`  | `''`            | Greenhouse board token. Required.                            |
| `root`            | `string`  | `'#grnhse_app'` | Selector for the element where the job board renders.        |
| `jobsPath`        | `string`  | `'/jobs/'`      | Path used by the “View All Jobs” link on detail views.       |
| `jobDetailRender` | `string`  | `'custom'`      | Detail rendering mode. Supports `'custom'` or `'iframe'`.    |
| `debounceMs`      | `number`  | `250`           | Debounce delay for title search.                             |
| `debug`           | `boolean` | `false`         | Enables lightweight console logging.                         |
| `metaFields`      | `array`   | `[]`            | Greenhouse metadata fields to expose as filters and columns. |
| `labels`          | `object`  | See source      | UI labels.                                                   |

## Metadata fields

Greenhouse metadata fields vary by board. Use `metaFields` to expose specific metadata values as filters and columns.

```js
metaFields: [
	{
		key: 'department',
		name: 'Business Unit',
		label: 'Department',
		allLabel: 'All Departments',
		param: 'd'
	}
]
```

| Property   | Description                                                  |
| ---------- | ------------------------------------------------------------ |
| `key`      | Internal key used by the JavaScript class. Prefer camelCase. |
| `name`     | Exact metadata field name from Greenhouse.                   |
| `label`    | Column/detail label shown in the UI.                         |
| `allLabel` | Default option label for the filter dropdown.                |
| `param`    | Query-string parameter used for that filter.                 |

## Demo metadata discovery

The included `index.html` can inspect a Greenhouse board and generate `metaFields` automatically.

Demo flow:

1. Enter a board token, or load the page with `?boardtoken=acme`.
2. Load the board.
3. Review discovered metadata fields.
4. Select fields to expose.
5. Apply the selected fields.

The selected board token and metadata fields are saved to `localStorage`.

When `?boardtoken=` is used, the selected metadata fields are reset so the newly loaded board starts from a clean configuration.

## Search

Search matches job titles only.

```js
searchableTitle: DomUtils.normalizeText(job.title || '')
```

## Job detail views

If the page URL includes `gh_jid`, the class loads a single job detail view.

```text
/jobs/?gh_jid=123456
```

### Custom detail rendering

The default mode is:

```js
jobDetailRender: 'custom'
```

Custom job detail views include:

* job title
* back link
* location link
* configured metadata links
* Greenhouse-hosted apply link, when `absolute_url` is available
* job description content

### Greenhouse iframe rendering

To render the Greenhouse-hosted application iframe directly, use:

```js
jobDetailRender: 'iframe'
```

Iframe mode renders an iframe using the Greenhouse embed application URL for the selected job.

## Application forms

This project does not render or submit Greenhouse application forms directly.

In `custom` detail mode, apply actions link to the Greenhouse-hosted application URL returned by the Job Board API.

In `iframe` detail mode, the Greenhouse-hosted application form is rendered in an iframe.

## Tracking

If the page URL includes `gh_src`, generated links preserve that value.

```text
/jobs/?gh_src=abc123
```

## Debug logging

Enable logs with:

```js
debug: true
```

Logged events include:

* initialization
* board load
* job detail load
* filter changes

## Barebones template

A minimal template can be used when you do not need the interactive metadata discovery page.

```html
<div id="grnhse_app"></div>

<script src="greenhouse-jobs.js"></script>
<script>
	new GreenhouseJobs({
		boardToken: 'YOUR_TOKEN',
		root: '#grnhse_app',
		jobsPath: '/jobs/',
		jobDetailRender: 'custom',
		metaFields: [
			{
				key: 'metaOne',
				name: 'YOUR_META_FIELD_1',
				label: 'Meta Field 1',
				allLabel: 'All Meta Field 1',
				param: 'm1'
			}
		]
	}).init();
</script>
```

## Browser support

The implementation uses modern browser APIs, including:

* `fetch`
* `URL`
* `URLSearchParams`
* `class`
* `const` / `let`
* spread syntax
* template literals

Transpile or polyfill as needed for older browsers.

## Production notes

Before using in production, review:

* accessibility
* empty/error states
* loading states
* analytics requirements
* SEO requirements
* styling and responsive behavior
* Greenhouse metadata naming
* legal/compliance requirements for job postings

## License

MIT
