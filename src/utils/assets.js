/** URL of a file in /public that also works when the site is hosted under a sub-path (e.g. GitHub Pages). */
export const asset = (path) => `${import.meta.env.BASE_URL}${String(path).replace(/^\//, '')}`;
