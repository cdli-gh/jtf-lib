const browserify = require('browserify');
const fs = require('node:fs');
const path = require('node:path');

function buildBrowserBundle(callback) {
    browserify(require.resolve('../src'), {
        standalone: 'JTF',
        // The pinned jtf-signlist assigns these without declaring them.
        // Give it module-local bindings instead of overwriting page globals.
        insertGlobalVars: {
            valuesAll: () => 'undefined',
            articles: () => 'undefined',
        },
    }).bundle(callback);
}

if (require.main === module) {
    buildBrowserBundle((error, source) => {
        if (error) throw error;
        const dist = path.join(__dirname, '..', 'dist');
        fs.mkdirSync(dist, { recursive: true });
        fs.writeFileSync(path.join(dist, 'jtf.js'), source);
    });
}

module.exports = buildBrowserBundle;
