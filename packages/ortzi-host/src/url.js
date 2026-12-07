// QuickJS has no URL; core-js's is spec-compliant. Its own file, so only bundles using URL get it.
import CoreURL from 'core-js-pure/stable/url/index.js';
import CoreURLSearchParams from 'core-js-pure/stable/url-search-params/index.js';

export const URL = globalThis.URL ?? CoreURL;
export const URLSearchParams = globalThis.URLSearchParams ?? CoreURLSearchParams;
