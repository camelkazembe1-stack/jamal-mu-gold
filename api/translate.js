"use strict";

// Vercel keeps the public /api/translate endpoint while the implementation
// lives directly in SERVER, outside the static web root.
module.exports = require("../SERVER/translator");
