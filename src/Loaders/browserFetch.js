// Defer to the browser without attaching node-fetch exports to window.fetch.
module.exports = (...args) => globalThis.fetch(...args);
