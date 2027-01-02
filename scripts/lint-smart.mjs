#!/usr/bin/env node
/**
 * Linter Runner for RoomMate (OXLint).
 *
 * Usage:
 *  node scripts/lint-smart.mjs [--fix] [paths...]
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rawArgs = process.argv.slice(2);
const isFix = rawArgs.includes('--fix');
const targets = rawArgs.filter((arg) => arg !== '--fix' && arg !== '--');
const targetArgs = targets.length > 0 ? targets : ['.'];

function resolveLocalBin(name) {
  const binName = process.platform === 'win32' ? `${name}.cmd` : name;
  const localPath = path.resolve(process.cwd(), 'node_modules', '.bin', binName);
  return fs.existsSync(localPath) ? localPath : null;
}

const cmd = resolveLocalBin('oxlint') || 'oxlint';
const oxlintArgs = ['-c', '.oxlintrc.json'];
if (isFix) oxlintArgs.push('--fix');
oxlintArgs.push(...targetArgs);

const result = spawnSync(cmd, oxlintArgs, { stdio: 'inherit' });
if (result.error) {
  console.error(`[lint-smart] Failed to execute ${cmd}:`, result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
