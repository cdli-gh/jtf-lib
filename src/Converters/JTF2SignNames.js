/* 
Functions to turn ATF and JTF into sign name "normalization" string.
*/
const { JSONPath } = require('jsonpath-plus');
const SL = require('jtf-signlist/index');
const { ATF2JTF, ATFLine2JTF } = require('./ATF2JTF.js');

const chr2ATF = ( Chr ) => {
    // Basic jtf chr to ATF converter.
    // ! Ignors damage and other extended information.
    let chrATF = `${Chr.value}${(Chr.index>1) ? Chr.index : ''}`;
    if (Chr.type && Chr.type.includes('num')){
        let unit = (Chr.unit) ? `${chr2ATF(Chr.unit)}` : null;
        chrATF = (unit && Chr.value!=='1')
            ? `${Chr.value}(${unit})` 
            : (unit) ? unit : chrATF ;
    } else if (Chr.type && Chr.type.includes('det')) {
        chrATF = `{${chrATF}}`;
    } else if (Chr.type && Chr.type.includes('GDLObject')) {
        chrATF = GDL2ATF( Chr );
    };
    // Modifiers are added by chr2SignName.
    return chrATF;
};

const GDL2ATF = ( Chr ) => {
    //
    return Chr.children.map( c => 
    ( c._class==='GDLOperator' ) 
    ? c.value
    : ( c._class==='chr' ) ? chr2ATF(c) : ''
    ).join('');
};

let path2lines = "$..*[?(@property==='_class' && @ ==='line')]^";

const modifiers2ATF = ( Chr ) => {
    // ATF for the modifiers of a sign: `~a` for allographs, `@t` etc. otherwise.
    return (Chr.modifiers || []).map( m =>
        `${(m.type==='allogr') ? '~' : '@'}${m.value}`
    ).join('');
};

const topLevelChrs = ( node, result=[] ) => {
    // Collect the signs of a JTF node, in order, without descending into a sign:
    // a qualifier, the parts of a compound and the unit of a number all belong
    // to the sign that contains them.
    if (Array.isArray(node)) {
        node.forEach( n => topLevelChrs(n, result) );
    } else if (node && typeof node === 'object') {
        if (node._class==='chr') {
            result.push(node);
        } else {
            Object.values(node).forEach( v => topLevelChrs(v, result) );
        };
    };
    return result;
};

const chr2SignName = ( Chr, nested=false ) => {
    // Sign name for a single JTF chr. A group nested in a compound is written in parentheses.
    if (Chr.reference) {
        // A qualified reading, e.g. sugx(|PA.SUD.EL|): the qualifier is the sign.
        return chr2SignName(Chr.reference);
    };
    if (Array.isArray(Chr.children)) {
        // A compound, e.g. |A.AN|: the names of its parts, joined by its operators.
        let parts = Chr.children.filter( c => ['chr', 'GDLOperator'].includes(c._class) );
        let name = parts.map( c =>
            (c._class==='GDLOperator') ? c.value : chr2SignName(c, true)
        ).join('');
        if (parts.length>1) {
            name = (nested) ? `(${name})` : `|${name}|`;
        };
        return `${name}${modifiers2ATF(Chr)}`;
    };
    let chrATF = chr2ATF(Chr);
    if ((Chr.modifiers || []).some( m => m.type==='allogr' )) {
        // An allograph belongs to the sign named in the text: SANGA~a, not ŠID~a.
        return `${chrATF.toUpperCase()}${modifiers2ATF(Chr)}`;
    };
    let ChrEntries = SL.findArticlesByATF(chrATF);
    let value = ChrEntries.values().next().value;
    let article = (value && value.article) ? value.article : null;
    // Names from the sign list are kept as written there (e.g. DUN3@g@g);
    // a reading the sign list doesn't know is uppercased instead.
    let name = (article) ? article.name : chrATF.toUpperCase();
    return `${name}${modifiers2ATF(Chr)}`;
};

const JTF2SignNames = ( jtf ) => {
    // Convert JTF to string of "abstract" sign representation 
    // based on sign name. Preserves lines.
    return JSONPath({path: path2lines, json: jtf})
    .map( l => JTFLine2SignNames(l)).join('\n');
};

const JTFLine2SignNames = ( line ) => {
    // Convert single JTF line to string of "abstract" sign representation 
    // based on sign name.
    return topLevelChrs(line).map( chr2SignName ).join(' ');
};

const ATF2SignNames = ( atf ) => {
    // Shortcut to JTF2SignNames for ATF string.
    return JTF2SignNames( ATF2JTF(atf) );
};

const ATFLine2SignNames = ( atf ) => {
    // Shortcut to JTF2SignNames for ATF line string.
    return JTFLine2SignNames( ATFLine2JTF(atf) );
};

exports.JTF2SignNames = JTF2SignNames;
exports.JTFLine2SignNames = JTFLine2SignNames;
exports.ATF2SignNames = ATF2SignNames;
exports.ATFLine2SignNames = ATFLine2SignNames;
