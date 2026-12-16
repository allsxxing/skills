#!/usr/bin/env node
// GJ only. Makes a new Skills MCP key on this machine and prints how to register it.
// The key does nothing until its SHA-256 fingerprint is added to Vercel or Supabase by hand,
// so running this grants no access on its own. Nothing is sent anywhere.
//
//   node mcp/scripts/new-key.mjs handoff grok-bot
//   node mcp/scripts/new-key.mjs write claude-desktop
import { createHash, randomBytes } from "node:crypto";

const [tier, ...labelParts] = process.argv.slice(2);
const label = labelParts.join("-").toLowerCase().replace(/[^a-z0-9-]/g, "");
if (!["handoff", "write"].includes(tier) || !label) {
  console.error("Usage: node mcp/scripts/new-key.mjs <handoff|write> <app-label>");
  process.exit(1);
}

const key = `sk_ase_${tier}_${randomBytes(32).toString("base64url")}`;
const hash = createHash("sha256").update(key).digest("hex");

console.log(`\nKey for ${label} (${tier} tier). Shown once; it is not stored anywhere:\n\n  ${key}\n`);
console.log(`SHA-256 fingerprint:\n\n  ${hash}\n`);
if (tier === "handoff") {
  console.log("Register it: Vercel > project skills > Settings > Environment Variables > SKILLS_KEY_HASHES.");
  console.log("Append the fingerprint (comma separated), save for Production, then redeploy.");
} else {
  console.log("Register it: Supabase > SQL editor, run:\n");
  console.log(`  insert into skills_private.write_keys (key_hash, label) values ('${hash}', '${label}');\n`);
  console.log("Live within 5 minutes (the server caches key checks), no redeploy needed.");
}
console.log("\nThen put the key in the app's connector as an Authorization: Bearer header. Do not paste it in chat.");
console.log(`Save the fingerprint with the app name. To revoke later: ${
  tier === "handoff"
    ? "remove it from SKILLS_KEY_HASHES and redeploy."
    : `delete from skills_private.write_keys where key_hash = '${hash}';`
}\n`);
