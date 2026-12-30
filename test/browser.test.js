const test = require('node:test');
const assert = require('node:assert/strict');
const { promisify } = require('node:util');
const vm = require('node:vm');
const build = promisify(require('../scripts/build-browser.js'));
const jtf = require('../src');

test('the standalone bundle parses ATF without a module loader or a network request', async () => {
    const source = await build();
    const logs = [];
    const page = {
        fetch: Object.freeze(() => assert.fail('unexpected request')),
        console: { log: message => logs.push(message) },
    };
    page.window = page.self = page;
    const globals = Object.keys(page);
    vm.runInNewContext(source.toString(), page);

    assert.equal(logs.length, 0);
    assert.deepEqual(Object.keys(page.JTF).sort(), Object.keys(jtf).sort());
    const atf = '&P123456 = Example\n#atf: lang sux\n@tablet\n@obverse\n1. {d}gibilx(NE)\n';
    const result = page.JTF.ATF2JTF(atf);
    assert.equal(result.success, true);
    assert.equal(JSON.stringify(result), JSON.stringify(jtf.ATF2JTF(atf)));
    assert.equal(page.JTF.Create('unknown').agent, 'JTFCRUD');
    assert.deepEqual(Object.keys(page).sort(), [...globals, 'JTF'].sort());
});
