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

	window.DomUtils = DomUtils;
})(window, document);
