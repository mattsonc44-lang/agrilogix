// netlify/lib/config.js
// Shared settings for every Netlify function. Change a model or the database URL
// here once instead of hunting through each function.
//
// Lives outside netlify/functions/ on purpose: Netlify deploys every top-level
// file in that folder as its own function. esbuild (netlify.toml → node_bundler)
// bundles this file into each function that requires it.

// Keep in sync with FIREBASE_URL in src/core/config.js (the browser side).
const FIREBASE_DB_URL = "https://agrilogix-1bd06-default-rtdb.firebaseio.com";

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";

// FAST: cheap, quick text/image extraction (ai-parse, label-lookup, scan-farm-map).
// ACCURATE: long multi-page document parsing (aph-parse-background).
const MODELS = {
  FAST:     "claude-haiku-4-5-20251001",
  ACCURATE: "claude-sonnet-4-6",
};

function anthropicHeaders(apiKey) {
  return {
    "Content-Type": "application/json",
    "x-api-key": apiKey,
    "anthropic-version": ANTHROPIC_VERSION,
  };
}

module.exports = { FIREBASE_DB_URL, ANTHROPIC_API_URL, ANTHROPIC_VERSION, MODELS, anthropicHeaders };
