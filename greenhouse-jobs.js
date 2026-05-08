/*
 * Greenhouse Jobs
 * A small vanilla JavaScript front-end for Greenhouse job boards.
 *
 * Expected markup:
 * <div id="grnhse_app"></div>
 *
 * Usage:
 * new GreenhouseJobs({
 * 	boardToken: 'your-board-token',
 * 	root: '#grnhse_app',
 * 	jobsPath: '/jobs/',
 * 	jobDetailRender: 'custom', // custom | iframe
 * 	metaFields: [
 * 		{
 * 			key: 'businessUnit',
 * 			name: 'Business Unit',
 * 			label: 'Business Unit',
 * 			allLabel: 'All Business Units',
 * 			param: 'm1'
 * 		}
 * 	]
 * }).init();
 */

(function (window, document) {
	'use strict';

	class DomUtils {
		static create(tagName, options = {}) {
			const element = document.createElement(tagName);

			Object.keys(options).forEach((key) => {
				const value = options[key];

				if (key === 'text') {
					element.textContent = value;
				} else if (key === 'html') {
					element.innerHTML = value;
				} else if (key === 'children') {
					value.forEach((child) => element.append(child));
				} else if (key === 'className') {
					element.className = value;
				} else if (key === 'data') {
					Object.keys(value).forEach((dataKey) => {
						element.dataset[dataKey] = value[dataKey];
					});
				} else {
					element.setAttribute(key, value);
				}
			});

			return element;
		}

		static decodeEntities(value) {
			const textarea = document.createElement('textarea');
			textarea.innerHTML = value || '';
			return textarea.value;
		}

		static stripText(value) {
			const parser = new DOMParser();
			const doc = parser.parseFromString(String(value || ''), 'text/html');
			return doc.body.textContent || '';
		}

		static normalizeText(value) {
			return DomUtils.stripText(DomUtils.decodeEntities(value))
				.toLowerCase()
				.replace(/\s*[\r\n]+\s*/g, ' ')
				.replace(/\s+/g, ' ')
				.replace(/[^\w\s]/g, '')
				.trim();
		}

		static uniqueSorted(values) {
			return [...new Set(values)].sort((a, b) => a.localeCompare(b));
		}

		static getValue(root, selector) {
			const element = root.querySelector(selector);
			return element ? element.value : '';
		}

		static setSelectValue(root, selector, value, validValues) {
			const select = root.querySelector(selector);

			if (!select || !value || !validValues.includes(value)) {
				return;
			}

			select.value = value;
		}

		static debounce(callback, delay) {
			let timer;

			return function (...args) {
				window.clearTimeout(timer);
				timer = window.setTimeout(() => callback.apply(this, args), delay);
			};
		}
	}

	class GreenhouseJobs {
		constructor(options = {}) {
			this.settings = {
				boardToken: '',
				root: '#grnhse_app',
				jobsPath: '/jobs/',
				jobDetailRender: 'custom',
				debounceMs: 250,
				debug: false,
				metaFields: [],
				labels: {
					searchPlaceholder: 'Search titles ...',
					allLocations: 'All Locations',
					role: 'Role',
					location: 'Location',
					noResults: 'No Results!',
					viewAllJobs: '< View All Jobs',
					applyNow: 'Apply for this job'
				},
				...options
			};

			this.root = document.querySelector(this.settings.root);
			this.params = new URLSearchParams(window.location.search);
			this.jobs = [];
			this.filters = {
				locations: []
			};
		}

		init() {
			this.log('init', {
				boardToken: this.settings.boardToken,
				params: Object.fromEntries(this.params.entries())
			});

			if (!this.root || !this.settings.boardToken) {
				return;
			}

			if (this.params.has('gh_jid')) {
				this.loadJobDetail(this.params.get('gh_jid'));
				return;
			}

			this.loadJobBoard();
		}

		async loadJobBoard() {
			try {
				const url = this.getBoardUrl();
				const data = await this.fetchJSON(url);

				this.jobs = Array.isArray(data.jobs) ? data.jobs.map((job) => this.normalizeJob(job)) : [];
				this.filters = this.getFilterOptions();

				this.log('board loaded', {
					jobs: this.jobs.length,
					filters: this.filters,
					raw: data
				});

				this.renderBoard();
				this.applyUrlFilters();
				this.filterJobs();
				this.root.classList.add('loaded');
				this.log('board ready');
			} catch (error) {
				this.renderError('Jobs could not be loaded.');
				console.error(error);
			}
		}

		async loadJobDetail(jobId) {
			if (this.settings.jobDetailRender === 'iframe') {
				this.renderGreenhouseIframe(jobId);
				return;
			}

			try {
				const url = this.getJobUrl(jobId);
				const raw = await this.fetchJSON(url);
				const job = this.normalizeJob(raw);

				this.log('job loaded', {
					job,
					raw
				});

				this.renderJobDetail(job);
				this.log('job ready');
			} catch (error) {
				this.renderError('Job details could not be loaded.');
				console.error(error);
			}
		}

		async fetchJSON(url) {
			const response = await fetch(url.toString(), {
				credentials: 'omit',
				headers: {
					Accept: 'application/json'
				}
			});

			if (!response.ok) {
				throw new Error(`Greenhouse request failed: ${response.status}`);
			}

			return response.json();
		}

		getBoardUrl() {
			return new URL(`https://boards-api.greenhouse.io/v1/boards/${this.settings.boardToken}/jobs/?content=true`);
		}

		getJobUrl(jobId) {
			return new URL(`https://boards-api.greenhouse.io/v1/boards/${this.settings.boardToken}/jobs/${encodeURIComponent(jobId)}?questions=true`);
		}

		renderGreenhouseIframe(jobId) {
			const iframe = DomUtils.create('iframe', {
				className: 'greenhouse-iframe',
				src: this.getGreenhouseIframeUrl(jobId).toString(),
				width: '100%',
				frameborder: '0',
				scrolling: 'yes',
				title: 'Greenhouse application form'
			});

			iframe.style.minHeight = '900px';
			iframe.style.border = '0';

			this.log('iframe job detail', {
				jobId,
				src: iframe.src
			});

			this.root.replaceChildren(iframe);
		}

		getGreenhouseIframeUrl(jobId) {
			const url = new URL('https://boards.greenhouse.io/embed/job_app');

			url.searchParams.set('for', this.settings.boardToken);
			url.searchParams.set('token', jobId);

			if (this.params.get('gh_src')) {
				url.searchParams.set('gh_src', DomUtils.stripText(this.params.get('gh_src')));
			}

			return url;
		}

		normalizeJob(job) {
			const metadata = this.getMetadataMap(job.metadata || []);
			const exposedMeta = this.getExposedMeta(metadata);

			return {
				id: job.id,
				title: job.title || '',
				content: DomUtils.decodeEntities(job.content || ''),
				absoluteUrl: job.absolute_url || '',
				location: job.location && job.location.name ? job.location.name : '',
				meta: exposedMeta,
				searchableTitle: DomUtils.normalizeText(job.title || ''),
				raw: job
			};
		}

		getMetadataMap(metadata) {
			return metadata.reduce((map, item) => {
				if (item && item.name && item.value != null) {
					map[item.name] = String(item.value);
				}

				return map;
			}, {});
		}

		getExposedMeta(metadata) {
			return this.settings.metaFields.reduce((output, field) => {
				output[field.key] = metadata[field.name] || '';
				return output;
			}, {});
		}

		getFilterOptions() {
			const filters = {
				locations: DomUtils.uniqueSorted(this.jobs.map((job) => job.location).filter(Boolean))
			};

			this.settings.metaFields.forEach((field) => {
				filters[field.key] = DomUtils.uniqueSorted(this.jobs.map((job) => job.meta[field.key]).filter(Boolean));
			});

			return filters;
		}

		renderBoard() {
			this.root.replaceChildren(
				this.createToolbar(),
				this.createListing()
			);

			this.bindFilterEvents();
		}

		createToolbar() {
			const toolbar = DomUtils.create('div', { id: 'toolbar' });
			const searchWrap = DomUtils.create('div', { className: 'search', autocomplete: 'off' });
			const search = DomUtils.create('input', {
				id: 'jobsearch',
				placeholder: this.settings.labels.searchPlaceholder,
				type: 'search'
			});

			searchWrap.append(search);
			toolbar.append(searchWrap);
			toolbar.append(this.createSelect('location', this.settings.labels.allLocations, this.filters.locations));

			this.settings.metaFields.forEach((field) => {
				toolbar.append(this.createSelect(field.key, field.allLabel, this.filters[field.key] || []));
			});

			return toolbar;
		}

		createSelect(key, label, options) {
			const select = DomUtils.create('select', {
				id: `filter-${key}`,
				autocomplete: 'off',
				data: {
					filterKey: key
				}
			});

			select.append(DomUtils.create('option', { value: '', text: label }));

			options.forEach((option) => {
				select.append(DomUtils.create('option', { value: option, text: option }));
			});

			return select;
		}

		createListing() {
			const listing = DomUtils.create('div', { id: 'listing' });
			const heading = DomUtils.create('div', { className: 'heading' });
			const jobs = DomUtils.create('div', { className: 'jobs' });
			const noResults = DomUtils.create('div', {
				className: 'no-results',
				text: this.settings.labels.noResults
			});

			heading.append(
				DomUtils.create('div', { className: 'col', text: this.settings.labels.role }),
				DomUtils.create('div', { className: 'col', text: this.settings.labels.location })
			);

			this.settings.metaFields.forEach((field) => {
				heading.append(DomUtils.create('div', { className: 'col', text: field.label }));
			});

			this.jobs.forEach((job) => {
				jobs.append(this.createJobRow(job));
			});

			listing.append(heading, jobs, noResults);
			return listing;
		}

		createJobRow(job) {
			const row = DomUtils.create('div', {
				className: 'job',
				data: this.getJobDataset(job)
			});

			const title = DomUtils.create('a', {
				href: this.withTracking(`?gh_jid=${encodeURIComponent(job.id)}`),
				text: job.title
			});

			row.append(
				DomUtils.create('div', { className: 'col', children: [title] }),
				DomUtils.create('div', { className: 'col', text: job.location })
			);

			this.settings.metaFields.forEach((field) => {
				row.append(DomUtils.create('div', { className: 'col', text: job.meta[field.key] || '' }));
			});

			return row;
		}

		getJobDataset(job) {
			const dataset = {
				searchableTitle: job.searchableTitle,
				location: job.location
			};

			this.settings.metaFields.forEach((field) => {
				dataset[field.key] = job.meta[field.key] || '';
			});

			return dataset;
		}

		renderJobDetail(job) {
			const wrap = DomUtils.create('div', { className: 'jobdetail' });
			const title = DomUtils.create('h2', { text: job.title });
			const back = DomUtils.create('a', {
				className: 'back',
				href: this.withTracking(this.settings.jobsPath),
				text: this.settings.labels.viewAllJobs
			});

			wrap.append(title, back);

			if (job.location) {
				wrap.append(this.createMetaLink(this.settings.labels.location, 'l', job.location));
			}

			this.settings.metaFields.forEach((field) => {
				const value = job.meta[field.key];

				if (value) {
					wrap.append(this.createMetaLink(field.label, field.param, value));
				}
			});

			if (job.absoluteUrl) {
				wrap.append(this.createApplyLink(job));
			}

			this.root.replaceChildren(wrap);
			this.root.insertAdjacentHTML('beforeend', job.content);
		}

		createApplyLink(job) {
			return DomUtils.create('a', {
				className: 'apply',
				href: this.withTracking(job.absoluteUrl),
				text: this.settings.labels.applyNow
			});
		}

		createMetaLink(label, param, value) {
			const link = DomUtils.create('a', {
				href: this.withTracking(`?${param}=${encodeURIComponent(value)}`),
				text: value
			});
			const meta = DomUtils.create('div', { className: 'meta' });

			meta.append(`${label}: `, link);
			return meta;
		}

		bindFilterEvents() {
			const search = this.root.querySelector('#jobsearch');
			const selects = [...this.root.querySelectorAll('#toolbar select')];

			if (search) {
				search.addEventListener('input', DomUtils.debounce(() => {
					this.filterJobs();
				}, this.settings.debounceMs));
			}

			selects.forEach((select) => {
				select.addEventListener('change', () => {
					this.updateUrlFilter(select.dataset.filterKey, select.value);
					this.filterJobs();
				});
			});
		}

		applyUrlFilters() {
			DomUtils.setSelectValue(this.root, '#filter-location', this.params.get('l'), this.filters.locations);

			this.settings.metaFields.forEach((field) => {
				DomUtils.setSelectValue(this.root, `#filter-${field.key}`, this.params.get(field.param), this.filters[field.key] || []);
			});
		}

		updateUrlFilter(key, value) {
			const param = this.getFilterParam(key);
			const url = new URL(window.location.href);

			if (!param) {
				return;
			}

			if (value) {
				url.searchParams.set(param, value);
			} else {
				url.searchParams.delete(param);
			}

			window.history.replaceState({}, document.title, url.toString());
			this.params = new URLSearchParams(url.search);
		}

		getFilterParam(key) {
			if (key === 'location') {
				return 'l';
			}

			const field = this.settings.metaFields.find((item) => item.key === key);
			return field ? field.param : '';
		}

		filterJobs() {
			const filters = this.getCurrentFilters();
			const rows = [...this.root.querySelectorAll('#listing .jobs .job')];
			let count = 0;

			rows.forEach((row) => {
				const matches = this.matchesFilters(row, filters);

				row.hidden = !matches;
				row.style.display = matches ? '' : 'none';
				row.classList.toggle('visible', matches);

				if (matches) {
					count += 1;
				}
			});

			this.toggleNoResults(count);
			this.log('filter', {
				filters,
				visible: count,
				total: rows.length
			});
		}

		getCurrentFilters() {
			const filters = {
				search: DomUtils.normalizeText(DomUtils.getValue(this.root, '#jobsearch')),
				location: DomUtils.getValue(this.root, '#filter-location')
			};

			this.settings.metaFields.forEach((field) => {
				filters[field.key] = DomUtils.getValue(this.root, `#filter-${field.key}`);
			});

			return filters;
		}

		matchesFilters(row, filters) {
			if (filters.search && !(row.dataset.searchableTitle || '').includes(filters.search)) {
				return false;
			}

			if (filters.location && row.dataset.location !== filters.location) {
				return false;
			}

			return this.settings.metaFields.every((field) => {
				return !filters[field.key] || row.dataset[field.key] === filters[field.key];
			});
		}

		toggleNoResults(count) {
			const noResults = this.root.querySelector('#listing .no-results');

			if (!noResults) {
				return;
			}

			noResults.classList.remove('found-yes', 'found-no');
			noResults.classList.add(`found-${count > 0 ? 'yes' : 'no'}`);
		}

		withTracking(href) {
			const source = this.params.get('gh_src');

			if (!source) {
				return href;
			}

			const url = new URL(href, window.location.origin);
			url.searchParams.set('gh_src', DomUtils.stripText(source));

			return `${url.pathname}${url.search}${url.hash}`;
		}

		log(label, data) {
			if (!this.settings.debug) {
				return;
			}

			if (data !== undefined) {
				console.log(`[GreenhouseJobs] ${label}`, data);
			} else {
				console.log(`[GreenhouseJobs] ${label}`);
			}
		}

		renderError(message) {
			this.root.replaceChildren(DomUtils.create('p', {
				className: 'greenhouse-error',
				text: message
			}));
		}
	}

	window.DomUtils = DomUtils;
	window.GreenhouseJobs = GreenhouseJobs;
})(window, document);
