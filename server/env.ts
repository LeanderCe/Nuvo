// Load .env and let it win over variables already set in the shell.
// Reason: an old ANTHROPIC_API_KEY or ANTHROPIC_AUTH_TOKEN exported in ~/.zshrc (from other tools)
// silently replaced the key in .env, so new keys "never worked".
import { config } from 'dotenv';
export const SHELL_HAD = {
  ANTHROPIC_API_KEY: !!process.env.ANTHROPIC_API_KEY,
  ANTHROPIC_AUTH_TOKEN: !!process.env.ANTHROPIC_AUTH_TOKEN,
};
// NUVO_TEST=1: tests pass their own settings (fake Junction etc.), .env must not overwrite them
config({ override: process.env.NUVO_TEST !== '1', quiet: true });
delete process.env.ANTHROPIC_AUTH_TOKEN;
