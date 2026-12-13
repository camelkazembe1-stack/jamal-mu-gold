"use strict";

// Vercel serverless entry point. The implementation and provider configuration
// remain under SERVER/api; the browser never receives the Z.ai credential.
module.exports = require("../SERVER/api/zai");
