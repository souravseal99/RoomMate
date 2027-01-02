#!/usr/bin/env node
/**
 * Shared RoomMate Guardrail Checker.
 * Used by BOTH `.githooks/pre-commit` (`--staged`) and GitHub Actions CI (`--base <ref> --head <ref>`).
 * Zero external dependencies.
 *
 * Checks:
 *  1. Protected file paths modified in the diff (bypassable locally ONLY with ALLOW_PROTECTED=1).
 *  2. Banned code patterns in ADDED lines (prevents regressions without blocking untouched legacy lines).
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const ALLOW_PROTECTED = process.env.ALLOW_PROTECTED === '1';

const PROTECTED_PATHS = [
  {
    name: 'DB schema change',
    pattern: /(^|\/)prisma\/schema\.prisma$/,
  },
  {
    name: 'DB migration change',
    pattern: /(^|\/)prisma\/migrations\//,
  },
  {
    name: 'Secrets / .env file committed',
    pattern: /(^|\/)\.env($|\.(?!example$))/,
  },
  {
    name: 'Private key, tfvars, or credential file committed',
    pattern: /(^|\/)(terraform\.tfvars(\.json)?|id_rsa|id_ed25519|.*\.(pem|key|p12|pfx))$/,
  },
  {
    name: 'Upstream shadcn/ui primitive modified (src/components/ui/)',
    pattern: /(^|\/)roommate-app\/src\/components\/ui\//,
  },
  {
    name: 'HTML file modified (roommate-app/index.html)',
    pattern: /(^|\/)roommate-app\/index\.html$/,
  },
  {
    name: 'Docker / deployment config modified',
    pattern: /(^|\/)(Dockerfile|docker-compose\.yml|vercel\.json)$/,
  },
  {
    name: 'CI workflow modified (.github/workflows/)',
    pattern: /(^|\/)\.github\/workflows\//,
  },
  {
    name: 'Custom CSS file added outside src/App.css and src/index.css',
    pattern: /^roommate-app\/src\/(?!App\.css$|index\.css$).+\.css$/,
  },
];

const ADDED_LINE_RULES = [
  {
    name: 'Prisma imported in a controller (violates 3-tier layering)',
    filePattern: /\.controller\.ts$/,
    linePattern: /@common\/utils\/prisma|from\s+["'].*prisma["']/,
  },
  {
    name: 'Direct `new PrismaClient()` outside prisma singleton',
    filePattern: /^roommate-server\/src\/(?!common\/utils\/prisma\.ts$).+\.ts$/,
    linePattern: /\bnew\s+PrismaClient\s*\(/,
  },
  {
    name: 'Raw hex color in JSX/TSX (use RoomMate semantic theme tokens)',
    filePattern: /^roommate-app\/src\/.+\.(tsx|jsx)$/,
    linePattern: /\b(bg|text|border|ring|fill|stroke|from|via|to)-\[#[0-9a-fA-F]{3,8}\]/,
  },
  {
    name: 'Lint or TypeScript check suppressed (eslint-disable / @ts-ignore / @ts-nocheck)',
    filePattern: /\.(ts|tsx|js|jsx|mjs)$/,
    linePattern: /(eslint-disable|@ts-ignore|@ts-nocheck)/,
  },
  {
    name: 'Unsafe CSRF exemption or loose endsWith matching',
    filePattern: /^roommate-server\/src\/.+\.ts$/,
    linePattern:
      /(skipCsrfProtection\s*\.add\(|\.endsWith\(\s*["']\/(login|register|csrf-token|seed)["'])/,
  },
  {
    name: 'Potential identity spoofing (paidById / fromUserId read from req.body)',
    filePattern: /^roommate-server\/src\/.+\.controller\.ts$/,
    linePattern:
      /req(uest)?\.body\s*(\.\s*(paidById|fromUserId)|.*\{\s*[^}]*\b(paidById|fromUserId)\b)/,
  },
  {
    name: 'Destructive wipe in seed script without explicit opt-in',
    filePattern: /prisma\/seed\.ts$/,
    linePattern: /\.deleteMany\s*\(/,
  },
  {
    name: 'Banned `prisma db push` (use local `db:migrate` -> commit SQL -> cloud `db:deploy`)',
    filePattern: /((^|\/)Dockerfile$|\.(yml|yaml|json|sh|js|mjs|ts|tsx)$)/,
    linePattern: /\bprisma\s+db\s+push\b/i,
  },
  {
    name: 'Session creation outside roommate-server/src/auth/ (only AuthService/OAuthService may issue sessions)',
    filePattern: /^roommate-server\/src\/(?!auth\/|__tests__\/).+\.ts$/,
    linePattern: /\bSessionRepo\.(createSession|upsertSession)\s*\(/,
  },
  {
    name: 'Destructive SQL in migration (use Expand-and-Contract or get explicit approval)',
    filePattern: /prisma\/migrations\/.+\.sql$/,
    linePattern:
      /\b(DROP\s+TABLE|DROP\s+COLUMN|TRUNCATE\s+(TABLE\s+)?\w+|ALTER\s+COLUMN\s+.+\s+TYPE)\b/i,
  },
  {
    name: 'Potential hardcoded secret or private key leaked in diff (never commit real secrets)',
    filePattern: /.*/,
    linePattern:
      /(-----BEGIN (RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----|\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{30,}\b|\bGOCSPX-[A-Za-z0-9_-]{20,}\b|\bAIza[0-9A-Za-z_-]{30,}\b|\bAKIA[0-9A-Z]{16}\b|\bsk_live_[0-9A-Za-z]{20,}\b)/,
  },
];

function parseArgs(argv) {
  const args = { staged: false, base: null, head: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--staged') {
      args.staged = true;
    } else if (argv[i] === '--base' && argv[i + 1]) {
      args.base = argv[++i];
    } else if (argv[i] === '--head' && argv[i + 1]) {
      args.head = argv[++i];
    }
  }
  return args;
}

function runGit(gitArgs) {
  return execFileSync('git', gitArgs, { encoding: 'utf8' });
}

function getChangedFiles(args) {
  const gitArgs = args.staged
    ? ['diff', '--cached', '--name-only', '--diff-filter=ACMR']
    : args.base && args.head
      ? ['diff', '--name-only', '--diff-filter=ACMR', `${args.base}...${args.head}`]
      : ['diff', '--name-only', '--diff-filter=ACMR', 'HEAD'];

  return runGit(gitArgs)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function getUnifiedDiff(args) {
  const gitArgs = args.staged
    ? ['diff', '--cached', '-U0', '--diff-filter=ACMR']
    : args.base && args.head
      ? ['diff', '-U0', '--diff-filter=ACMR', `${args.base}...${args.head}`]
      : ['diff', '-U0', '--diff-filter=ACMR', 'HEAD'];

  return runGit(gitArgs);
}

function checkProtectedFiles(files) {
  const violations = [];
  for (const file of files) {
    for (const rule of PROTECTED_PATHS) {
      if (rule.pattern.test(file)) {
        violations.push({
          type: 'protected-file',
          rule: rule.name,
          file,
        });
      }
    }
  }
  return violations;
}

function checkAddedLines(diffText) {
  const violations = [];
  let currentFile = '';

  for (const line of diffText.split('\n')) {
    if (line.startsWith('+++ b/')) {
      currentFile = line.slice(6).trim();
      continue;
    }

    if (
      !currentFile ||
      currentFile === 'scripts/check-guardrails.mjs' ||
      !line.startsWith('+') ||
      line.startsWith('+++')
    ) {
      continue;
    }

    const content = line.slice(1);
    for (const rule of ADDED_LINE_RULES) {
      if (rule.filePattern.test(currentFile) && rule.linePattern.test(content)) {
        violations.push({
          type: 'code-rule',
          rule: rule.name,
          file: currentFile,
          snippet: content.trim().slice(0, 120),
        });
      }
    }
  }

  return violations;
}

const BACKEND_ONLY_PACKAGES = new Set([
  'express',
  'prisma',
  '@prisma/client',
  'bcrypt',
  'ioredis',
  'helmet',
  'cookie-parser',
  'cors',
  'csrf-csrf',
  'morgan',
  'jsonwebtoken',
  'express-rate-limit',
  'express-validator',
]);

const FRONTEND_ONLY_PACKAGES = new Set([
  'react',
  'react-dom',
  'react-router-dom',
  'vite',
  'tailwindcss',
  '@tailwindcss/vite',
  '@tanstack/react-query',
  'lucide-react',
  'recharts',
  'framer-motion',
]);

function readJsonSafe(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function checkPackageOwnership(files) {
  const violations = [];

  for (const file of files) {
    if (!/(^|\/)package\.json$/.test(file)) continue;
    const pkg = readJsonSafe(file);
    if (!pkg) continue;

    if (file === 'package.json') {
      const rootDeps = Object.keys(pkg.dependencies || {});
      if (rootDeps.length > 0) {
        violations.push({
          type: 'code-rule',
          rule: 'Root package.json must not contain runtime dependencies (only shared devDependencies)',
          file,
          snippet: rootDeps.join(', '),
        });
      }
      continue;
    }

    const allDeps = [
      ...Object.keys(pkg.dependencies || {}),
      ...Object.keys(pkg.devDependencies || {}),
    ];

    if (file === 'roommate-app/package.json') {
      for (const dep of allDeps) {
        if (BACKEND_ONLY_PACKAGES.has(dep)) {
          violations.push({
            type: 'code-rule',
            rule: 'Backend-only package added to roommate-app/package.json',
            file,
            snippet: dep,
          });
        }
      }
    }

    if (file === 'roommate-server/package.json') {
      for (const dep of allDeps) {
        if (FRONTEND_ONLY_PACKAGES.has(dep) || dep.startsWith('@radix-ui/')) {
          violations.push({
            type: 'code-rule',
            rule: 'Frontend-only package added to roommate-server/package.json',
            file,
            snippet: dep,
          });
        }
      }
    }
  }

  return violations;
}

function checkSchemaMigrationPairing(files) {
  const hasSchemaChange = files.some((file) => /(^|\/)prisma\/schema\.prisma$/.test(file));
  if (!hasSchemaChange) {
    return [];
  }

  const hasMigrationFile = files.some((file) =>
    /(^|\/)prisma\/migrations\/.+\/migration\.sql$/.test(file)
  );

  if (hasMigrationFile) {
    return [];
  }

  return [
    {
      type: 'code-rule',
      rule: 'DB schema changed without a matching migration SQL file (not bypassable with ALLOW_PROTECTED=1)',
      file: 'roommate-server/prisma/schema.prisma',
      snippet:
        'Run `pnpm run db:migrate` and commit the generated prisma/migrations/*/migration.sql',
    },
  ];
}

function checkOpenApiRoutePairing(files, diffText) {
  const hasOpenApiUpdate = files.some((file) =>
    /(^|\/)roommate-server\/src\/docs\/openapi\.yaml$/.test(file)
  );
  if (hasOpenApiUpdate) {
    return [];
  }

  let currentFile = '';
  const routeAdditions = [];
  const routeDefPattern = /\.(get|post|put|patch|delete)\s*\(/i;

  for (const line of diffText.split('\n')) {
    if (line.startsWith('+++ b/')) {
      currentFile = line.slice(6).trim();
      continue;
    }

    if (
      !currentFile ||
      !/^roommate-server\/src\/.*\.routes\.ts$/.test(currentFile) ||
      !line.startsWith('+') ||
      line.startsWith('+++')
    ) {
      continue;
    }

    const content = line.slice(1);
    if (routeDefPattern.test(content)) {
      routeAdditions.push({ file: currentFile, snippet: content.trim().slice(0, 120) });
    }
  }

  if (routeAdditions.length === 0) {
    return [];
  }

  return [
    {
      type: 'code-rule',
      rule: 'New or modified API route without updating roommate-server/src/docs/openapi.yaml (not bypassable with ALLOW_PROTECTED=1)',
      file: routeAdditions[0].file,
      snippet: `${routeAdditions[0].snippet} — document this endpoint in roommate-server/src/docs/openapi.yaml`,
    },
  ];
}

function checkTestMirrorFolders(files) {
  const allowedVirtual = new Set(['integration', 'routes', 'helpers']);
  const violations = [];
  const checked = new Set();

  for (const file of files) {
    const match = file.match(/^roommate-server\/src\/__tests__\/([^/]+)\//);
    if (!match) continue;
    const domain = match[1];
    if (allowedVirtual.has(domain) || checked.has(domain)) continue;
    checked.add(domain);

    if (!fs.existsSync(`roommate-server/src/${domain}`)) {
      violations.push({
        type: 'code-rule',
        rule: 'Test folder does not match any source domain under roommate-server/src/ (mirror drift / typo)',
        file,
        snippet: `Missing matching folder: roommate-server/src/${domain}/`,
      });
    }
  }

  return violations;
}

function main() {
  const args = parseArgs(process.argv.slice(2));

  let changedFiles = [];
  let diffText = '';
  try {
    changedFiles = getChangedFiles(args);
    diffText = getUnifiedDiff(args);
  } catch (err) {
    console.error('[guardrails] Failed to inspect diff:', err.message);
    process.exit(1);
  }

  if (changedFiles.length === 0) {
    console.log('[guardrails] No changed files to check.');
    process.exit(0);
  }

  const protectedViolations = ALLOW_PROTECTED ? [] : checkProtectedFiles(changedFiles);
  const codeViolations = checkAddedLines(diffText);
  const packageViolations = checkPackageOwnership(changedFiles);
  const schemaMigrationViolations = checkSchemaMigrationPairing(changedFiles);
  const openApiViolations = checkOpenApiRoutePairing(changedFiles, diffText);
  const testMirrorViolations = checkTestMirrorFolders(changedFiles);
  const allViolations = [
    ...protectedViolations,
    ...codeViolations,
    ...packageViolations,
    ...schemaMigrationViolations,
    ...openApiViolations,
    ...testMirrorViolations,
  ];

  if (allViolations.length === 0) {
    console.log(`[guardrails] All checks passed across ${changedFiles.length} changed file(s).`);
    process.exit(0);
  }

  console.error('\n[guardrails] Violations detected:\n');
  for (const v of allViolations) {
    if (v.type === 'protected-file') {
      console.error(`  - [PROTECTED] ${v.rule}: ${v.file}`);
    } else {
      console.error(`  - [CODE RULE] ${v.rule}`);
      console.error(`    File: ${v.file}`);
      console.error(`    Line: ${v.snippet}`);
    }
  }

  if (protectedViolations.length > 0) {
    console.error(
      '\nTip: For an approved protected-file edit locally, rerun with ALLOW_PROTECTED=1.\n'
    );
  }

  process.exit(1);
}

main();
