const test = require('node:test');
const assert = require('node:assert');
const { ATF2JTF } = require('../src/Converters/ATF2JTF.js');

const errorsOfALine = ( line ) => ATF2JTF(
    ['&P123456 = OIP 115, 164', '#atf: lang sux', '@tablet', '@obverse', line, ''].join('\n')
).errors;

const readingsWithoutASign = ( line ) => errorsOfALine(line)
    .filter( error => error.type==='xReadingWithoutSign' )
    .map( error => error.reading );

test('accepts a reading with the index x and its sign (#7)', () => {
    for (const line of ['2. mu-kux(DU)', '2. mu-kux(DU)#?', '2. mu-ku[x(DU)]', '2. _kux(DU)_', '2. sugx(|PA.SUD.EL|)', '2. {d}gibilx(NE)']) {
        assert.deepStrictEqual(errorsOfALine(line), [], line);
    }
});

test('reports a reading with the index x without a sign (#7)', () => {
    for (const line of ['2. mu-kux', '2. mu-kux#', '2. kux-ra', '2. [mu]-kux]', '2. _kux_', '2. {kux}ra', '2. mu-kuₓ e2']) {
        assert.strictEqual(readingsWithoutASign(line).length, 1, line);
    }
});

test('reports a space between the reading and its sign (#7)', () => {
    const errors = errorsOfALine('2. mu-kux (DU)');
    assert.strictEqual(errors.length, 1);
    assert.strictEqual(errors[0].line, 5);
    assert.strictEqual(errors[0].column, 7);
    assert.strictEqual(errors[0].reading, 'kux');
});

test('leaves unreadable signs, compounds and signs that may be present alone', () => {
    for (const line of ['2. x x-ra [x]', '2. |KAxSZU|', '2. ul9(URxA)', '2. mu (DU)', '2. [(e2-gal) x]', '2. mu ($ see kux $)']) {
        assert.deepStrictEqual(readingsWithoutASign(line), [], line);
    }
});
