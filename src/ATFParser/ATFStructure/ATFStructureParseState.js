const inlineLexer = require('../ATFInline/ATFtextTokenizer.js').lexer;

/*---/ State of one structure parse /-----------------------------------------*/

const structureParseState = {
	meta: {},
	errors: [],
	warnings: [],
	compositeNumbersByLinkLetter: {},
	languageSwitchCodes: null,
};

const resetStructureParseState = function( languageSwitchCodes=null ){
	structureParseState.meta = {};
	structureParseState.errors = [];
	structureParseState.warnings = [];
	structureParseState.compositeNumbersByLinkLetter = {};
	structureParseState.languageSwitchCodes = ( Array.isArray(languageSwitchCodes) )
		? new Set( languageSwitchCodes.map( code => String(code).trim().toLowerCase() ).filter( code => code!=='' ) )
		: null;
};

const uniqueMessages = function( messages ){
	let seen = new Set();
	return messages.filter( message => {
		let key = JSON.stringify(message);
		if (seen.has(key)) { return false };
		seen.add(key);
		return true;
	});
};

const patternOfALinkLetterDefinition = /^\s*def\s+([A-Z])\s*=\s*(Q\d{6})(?!\d)/;

const recordLinkLetterDefinition = function( linkProtocolValue ){
	let definition = String(linkProtocolValue).match( patternOfALinkLetterDefinition );
	if ( definition ){
		structureParseState.compositeNumbersByLinkLetter[definition[1]] = definition[2];
	};
};

const compositeNumberOfALink = function( linkTarget ){
	let compositeNumber = linkTarget.match(/Q\d{6}/);
	if ( compositeNumber ){ return compositeNumber[0] };
	return structureParseState.compositeNumbersByLinkLetter[linkTarget] || null;
};

/*---/ Language switch codes /-----------------------------------------------*/

const patternOfALanguageSwitch = /(^|[ \[{<(_])%([a-z][a-z\d]*(?:-[a-z\d]+)*)(?:\/[a-z]+)?(?= |$)/g;

const patternOfAnInlineComment = /\(\$.*?\$\)/g;

const messagesOfTheUnknownLanguageSwitchCodes = function( inlineStr, toLine, columnOfTheFirstCharacter ){
	let knownCodes = structureParseState.languageSwitchCodes;
	if ( knownCodes===null ){ return [] };
	let inlineStrWithoutComments = inlineStr.replace( patternOfAnInlineComment, comment => ' '.repeat(comment.length) );
	let messages = [];
	for ( let languageSwitch of inlineStrWithoutComments.matchAll(patternOfALanguageSwitch) ){
		let code = languageSwitch[2];
		if ( knownCodes.has(code) ){ continue };
		messages.push({
			agent: 'ATF language switch',
			type: 'unknownLanguageCode',
			code: code,
			line: toLine,
			column: columnOfTheFirstCharacter + languageSwitch.index + languageSwitch[1].length,
			message: 'The language code %'+code+' is not in the list of languages.',
		});
	};
	return messages;
};

/*---/ Readings with the index x /-------------------------------------------*/

const tokenTypesOfAReading = ['val', 'VAL', 'valL', 'VALL'];
const tokenTypesOfTheIndexX = ['x_s', 'xL_s', 'x_u'];
const lexerStatesOutsideOfASign = ['main', 'logo'];
const patternOfTheModifiersFlagsAndBrackets = /^(?:[@~][a-z\d]+|[#?!*[\]])*/;

const messagesOfTheXReadingsWithoutASign = function( inlineStr, toLine, columnOfTheFirstCharacter ){
	// A reading with the index x needs its sign directly after it: kux(DU).
	// GUDxTUL2 is a compound without its | |, so an x before another sign is left alone.
	let messages = [];
	let previousToken = null;
	try {
		inlineLexer.reset( inlineStr );
		for ( let token = inlineLexer.next(); token; token = inlineLexer.next() ){
			let isXReading = previousToken
				&& tokenTypesOfAReading.includes(previousToken.type)
				&& tokenTypesOfTheIndexX.includes(token.type)
				&& lexerStatesOutsideOfASign.includes(inlineLexer.state);
			if ( isXReading ){
				let textAfterTheX = inlineStr.slice( token.offset + token.text.length )
					.replace( patternOfTheModifiersFlagsAndBrackets, '' );
				if ( !/^[(|\p{L}\p{N}]/u.test(textAfterTheX) ){
					let reading = previousToken.text.replace(/[[\]]/g, '') + token.text;
					let column = columnOfTheFirstCharacter + previousToken.offset;
					messages.push({
						agent: 'ATF reading',
						type: 'xReadingWithoutSign',
						reading: reading,
						line: toLine,
						column: column,
						text: 'Line '+toLine+', character '+column+': the reading '+reading+' needs its sign in parentheses directly after it, without a space, as in kux(DU).',
					});
				};
			};
			previousToken = token;
		};
	} catch ( error ){
		// The parser reports the character that the lexer cannot read.
	};
	return messages;
};

module.exports = {
	structureParseState,
	resetStructureParseState,
	uniqueMessages,
	recordLinkLetterDefinition,
	compositeNumberOfALink,
	messagesOfTheUnknownLanguageSwitchCodes,
	messagesOfTheXReadingsWithoutASign,
};
