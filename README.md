# Greenhouse Vanilla JS

A small vanilla JavaScript front-end for Greenhouse job boards.

This project is meant to be a practical example of how far you can get with plain JavaScript before reaching for a framework. It fetches jobs from the Greenhouse Job Board API, renders a searchable/filterable job listing, supports job detail pages, preserves simple URL filters, and lets you expose arbitrary Greenhouse metadata fields as filters and columns.

## Why

A lot of front-end work is still just orchestration:

* fetch some JSON
* normalize the data
* render a modest interface
* wire up search and filters
* preserve enough URL state to make the UI shareable

For that kind of prototype, vanilla JavaScript is often enough. This repo is not trying to replace Greenhouse. It is a lightweight custom presentation layer for the public job board data.

## Features

* No framework dependency
* No jQuery dependency
* Fetches public Greenhouse job board JSON
* Renders a job listing
* Renders job detail views
* Search support
* Location filtering
* Configurable metadata filters and columns
* Query-string filter state
* Greenhouse `gh_src` tracking preservation
* Optional debug logging
* Apply links route back to the Greenhouse-hosted application flow
* Demo page can inspect a board token and discover available metadata fields

## Files

```text
index.html
	Interactive demo/playground.
	Enter a board token, inspect available metadata fields, select the fields to expose, and run the board locally.

greenhouse-jobs.js
	Reusable vanilla JavaScript class.
	Handles fetching, normalizing, rendering, filtering, and job detail views.
```

## Quick start

Clone the repo and serve the files from a local web server.

```bash
python3 -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

Enter a Greenhouse board token, such as the value used in a Greenhouse board URL:

```text
https://boards.greenhouse.io/{boardToken}
```

The demo page will fetch that board, inspect available metadata fields, and let you choose which fields to expose as filters and listing columns.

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

## Configuration

### `boardToken`

The Greenhouse board token.

```js
boardToken: 'your-board-token'
```

For a board URL like this:

```text
https://boards.greenhouse.io/acme
```

The token is:

```text
acme
```

### `root`

The selector for the element where the job board should render.

```js
root: '#grnhse_app'
```

### `jobsPath`

The URL path used for the main jobs listing. This is used by the “View All Jobs” link on job detail views.

```js
jobsPath: '/jobs/'
```

### `metaFields`

An array of Greenhouse metadata fields to expose as filters and listing columns.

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

Each field supports:

| Property   | Purpose                                              |
| ---------- | ---------------------------------------------------- |
| `key`      | Internal camelCase key used by the JavaScript class. |
| `name`     | Exact metadata field name from Greenhouse.           |
| `label`    | Column/detail label shown in the UI.                 |
| `allLabel` | Default option label for the filter dropdown.        |
| `param`    | Query-string parameter used for that filter.         |

Greenhouse metadata is arbitrary per board. The demo page can inspect a board and show the available metadata keys so you do not have to guess.

### `debug`

Enables lightweight console logging.

```js
debug: true
```

Useful while inspecting the API response, normalized jobs, generated filters, and current filter state.

## Search behavior

Search is intentionally simple. The current implementation searches job titles only.

That keeps the UI predictable. Searching full job descriptions can be noisy because job descriptions often contain boilerplate language, legal copy, benefits text, and repeated terms across many roles.

## Application forms

This project does not render or submit Greenhouse application forms directly.

The job detail view links back to the Greenhouse-hosted application URL when `absolute_url` is available. That keeps the custom UI focused on job discovery while leaving form validation, file uploads, anti-spam behavior, and submission handling to Greenhouse.

## Tracking

If the page is loaded with a `gh_src` query parameter, the value is preserved on generated Greenhouse links.

Example:

```text
/jobs/?gh_src=abc123
```

Generated job detail and apply links will keep that tracking value.

## Demo metadata discovery

The included `index.html` demo can:

1. accept a board token
2. fetch the public job board data
3. scan the returned jobs for metadata keys
4. show those metadata keys as checkboxes
5. save the selected fields to `localStorage`
6. boot the job board using those selected fields

This makes the project easier to test against different Greenhouse boards without editing JavaScript.

## Notes

This is a front-end prototype/reference implementation. For production usage, review accessibility, error states, analytics, SEO requirements, styling, browser support, and any legal/compliance requirements around job postings.

## License

MIT
