#!/usr/bin/env node
/**
 * Pre-Tool Guardrail Script for AI coding agents (Claude Code PreToolUse hook).
 * Reads a JSON tool-call payload from stdin.
 * Exits 2 with a stderr message to BLOCK the tool call; exits 0 to ALLOW.
 */

import fs from 'node:fs';
import path from 'node:path';

const BLOCKED_COMMANDS = [
  {
    name: 'No outward, mutating, or history-rewriting Git commands without approval (read-only status/log/diff/show allowed)',
    pattern:
      /(^|[;&|]\s*)git\s+(push|commit|rebase|reset|checkout|switch|merge|cherry-pick|revert|clean|stash|am|apply|pull|fetch|tag|init|clone|rm|mv|add|restore|branch\s+-[dDmM])\b/i,
  },
  {
    name: 'No package install/uninstall without approval',
    pattern:
      /(^|[;&|]\s*)(npm\s+(install|i|ci|uninstall|rm|add|update)\b|yarn\s+(add|remove)\b|pnpm\s+(add|remove|install)\b)/i,
  },
  {
    name: 'No Prisma schema/migration commands without approval',
    pattern:
      /\bprisma\s+(migrate\s+(dev|deploy|reset|resolve)|db\s+push|db\s+execute|db\s+seed|studio)\b/i,
  },
  {
    name: 'No mutating npm DB scripts without approval (db:migrate:status is allowed)',
    pattern:
      /(^|[;&|]\s*)npm\s+run\s+db:(flush:dev|migrate(?!:status)|seed|seed:idempotent|studio)\b/i,
  },
  {
    name: 'No destructive shell/database commands',
    pattern:
      /(\brm\s+-[a-zA-Z]*r[a-zA-Z]*f\b|\bdocker\s+compose\s+down\s+-[a-zA-Z]*v\b|\bDROP\s+TABLE\b|\bTRUNCATE\s+TABLE\b|--force-destructive-wipe)/i,
  },
  {
    name: 'No hook bypass flags (--no-verify)',
    pattern: /--no-verify\b/i,
  },
  {
    name: 'No direct .env file inspection',
    pattern:
      /(^|[;&|]\s*)(cat|head|tail|less|more|grep|sed|awk|echo)\s+.*\.env(\b|$)(?!\.example)/i,
  },
];

const PROTECTED_PATH_PATTERNS = [
  {
    name: 'Protected DB schema (requires explicit approval)',
    pattern: /(^|\/)prisma\/schema\.prisma$/,
  },
  {
    name: 'Protected DB migrations (requires explicit approval)',
    pattern: /(^|\/)prisma\/migrations\//,
  },
  {
    name: 'Protected .env / secrets file',
    pattern: /(^|\/)\.env($|\.(?!example$))/,
  },
  {
    name: 'Protected shadcn/ui primitives (do not edit src/components/ui/)',
    pattern: /(^|\/)roommate-app\/src\/components\/ui\//,
  },
  {
    name: 'Protected HTML file (requires explicit approval)',
    pattern: /(^|\/)roommate-app\/index\.html$/,
  },
  {
    name: 'Protected CI workflow (requires explicit approval)',
    pattern: /(^|\/)\.github\/workflows\//,
  },
  {
    name: 'Protected Docker / deploy config (requires explicit approval)',
    pattern: /(^|\/)(Dockerfile|docker-compose\.yml|vercel\.json)$/,
  },
  {
    name: 'Protected package manifest (requires explicit approval)',
    pattern: /(^|\/)(package\.json|package-lock\.json)$/,
  },
];

function block(reason, detail) {
  process.stderr.write(
    `[RoomMate Guardrail BLOCKED] ${reason}\n` +
      (detail ? `Detail: ${detail}\n` : '') +
      `Ask the user for explicit approval before proceeding.\n`
  );
  process.exit(2);
}

function normalizePath(filePath) {
  if (!filePath || typeof filePath !== 'string') return '';
  const rel = path.relative(process.cwd(), filePath);
  return (rel && !rel.startsWith('..') ? rel : filePath).replaceAll('\\', '/');
}

function main() {
  let raw = '';
  try {
    raw = fs.readFileSync(0, 'utf8');
  } catch {
    process.exit(0);
  }

  if (!raw.trim()) {
    process.exit(0);
  }

  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    process.exit(0);
  }

  const toolName = String(payload.tool_name || payload.toolName || '');
  const toolInput = payload.tool_input || payload.toolInput || {};

  // 1. Shell / Bash command checks
  if (/^(Bash|Shell|RunCommand|run_command)$/i.test(toolName)) {
    const cmd = String(toolInput.command || toolInput.CommandLine || '');
    for (const rule of BLOCKED_COMMANDS) {
      if (rule.pattern.test(cmd)) {
        block(rule.name, cmd);
      }
    }
    process.exit(0);
  }

  // 2. File write / edit / read checks
  const targetPath = normalizePath(toolInput.file_path || toolInput.path || toolInput.Path || '');

  if (!targetPath) {
    process.exit(0);
  }

  // Block even reads of real .env files
  if (/(^|\/)\.env($|\.(?!example$))/.test(targetPath)) {
    block('Protected .env / secrets file access', targetPath);
  }

  // Block edits/writes to protected paths
  if (/^(Write|Edit|MultiEdit|NotebookEdit|write_file|edit_file)$/i.test(toolName)) {
    for (const rule of PROTECTED_PATH_PATTERNS) {
      if (rule.pattern.test(targetPath)) {
        block(rule.name, targetPath);
      }
    }
  }

  process.exit(0);
}

main();
