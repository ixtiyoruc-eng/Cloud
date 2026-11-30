// prints cue list as JSON
global.window=undefined; require(require('path').join(__dirname,'..','engine','captions.js')); console.log(JSON.stringify(globalThis.Captions.cues()));
