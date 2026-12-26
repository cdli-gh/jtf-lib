const test = require('node:test');
const assert = require('node:assert');
const { ATFLine2SignNames, ATF2SignNames } = require('../src/Converters/JTF2SignNames.js');

test('keeps sign-list names as written, modifiers in lowercase (#18)', () => {
    assert.strictEqual(ATFLine2SignNames('aga'), 'DUN3@g@g');
});

test('uses the qualifier as the sign of a qualified reading (#17)', () => {
    assert.strictEqual(ATFLine2SignNames('sugx(|PA.SUD.EL|)'), '|PA.SUD.EL|');
});

test('gives a compound once, with its parts and operators', () => {
    assert.strictEqual(ATFLine2SignNames('|A.AN|'), '|A.AN|');
});

test('does not repeat the unit of a number', () => {
    assert.strictEqual(ATFLine2SignNames('1(disz) sze'), 'DIŠ ŠE');
});

test('adds the modifiers written in the ATF', () => {
    assert.strictEqual(ATFLine2SignNames('kur@t'), 'KUR@t');
    assert.strictEqual(ATFLine2SignNames('ninda2~a'), 'NINDA2~a');
});

test('keeps the sign named in the text when it has an allograph modifier', () => {
    assert.strictEqual(ATFLine2SignNames('SANGA~a'), 'SANGA~a');
    assert.strictEqual(ATFLine2SignNames('DU8~a'), 'DU8~a');
    assert.strictEqual(ATFLine2SignNames('GESZTIN~c'), 'GEŠTIN~c');
});

test('puts a group nested in a compound in parentheses', () => {
    assert.strictEqual(ATFLine2SignNames('|TUMx(U.U.U)|'), '|TUM×(U.U.U)|');
});

test('does not fail on a determinative inside angle brackets', () => {
    assert.doesNotThrow(() => ATFLine2SignNames('isz7{<ki>}-ma'));
});

test('still resolves plain readings', () => {
    assert.strictEqual(ATFLine2SignNames('lugal-e'), 'LUGAL E');
});

test('keeps one output line per ATF line', () => {
    const atf = [
        '&P000001 = Test',
        '#atf: lang sux',
        '@tablet',
        '@obverse',
        '1. lugal-e',
        '2. sugx(|PA.SUD.EL|)',
        '',
    ].join('\n');
    assert.strictEqual(ATF2SignNames(atf), 'LUGAL E\n|PA.SUD.EL|');
});
