"use strict";

// Vercel serverless entry point. The implementation and provider configuration
// remain directly under SERVER; the browser never receives the Z.ai credential.
module.exports = require("../SERVER/zai");
