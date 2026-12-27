#!/usr/bin/env node
/**
 * Smart Linter Runner for RoomMate.
 * Policy:
 *  - Default linter: OXLint (fast, Rust-based).
 *  - Fallback linter: ESLint (runs ONLY if OXLint binary is missing or cannot execute).
 *  - NEVER runs both linters simultaneously.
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

function canRunOxlint(oxlintBin) {
  const cmd = oxlintBin || 'oxlint';
  const probe = spawnSync(cmd, ['--version'], { stdio: 'ignore' });
  return !probe.error && probe.status === 0;
}

function runTool(cmd, args) {
  const result = spawnSync(cmd, args, { stdio: 'inherit' });
  if (result.error) {
    console.error(`[lint-smart] Failed to execute ${cmd}:`, result.error.message);
    process.exit(1);
  }
  process.exit(result.status ?? 1);
}

const oxlintBin = resolveLocalBin('oxlint');
if (canRunOxlint(oxlintBin)) {
  const cmd = oxlintBin || 'oxlint';
  const oxlintArgs = ['-c', '.oxlintrc.json'];
  if (isFix) oxlintArgs.push('--fix');
  oxlintArgs.push(...targetArgs);
  runTool(cmd, oxlintArgs);
} else {
  console.warn('[lint-smart] OXLint is not available on this system. Falling back to ESLint.');
  const eslintBin = resolveLocalBin('eslint');
  const cmd = eslintBin || 'eslint';
  const eslintArgs = isFix ? ['--fix', ...targetArgs] : [...targetArgs];
  runTool(cmd, eslintArgs);
}
