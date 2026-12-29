import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Automated Schema Compatibility Check:
 * Verifies that migrations in numeric order define all tables/columns/RPCs referenced
 * by application code, and catches known regressions (e.g. inspections.report).
 */
const migrationsDir = join(process.cwd(), 'supabase', 'migrations');
const migrationFiles = readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
const allSql = migrationFiles.map((f) => readFileSync(join(migrationsDir, f), 'utf8')).join('\n');

const requiredObjects = [
  'create table public.profiles',
  'create table public.properties',
  'create table public.inspections',
  'create table public.inspection_checklists',
  'create table public.inspection_media',
  'create table public.maintenance_requests',
  'create table public.maintenance_quotes',
  'create table public.notifications',
  'create table if not exists public.manual_payments',
  'create table if not exists public.utility_bills',
  'create table if not exists public.user_invitations',
  'create table if not exists public.contact_inquiries',
  'function public.decide_maintenance_quote',
  'function public.advance_maintenance',
  'function public.finalize_inspection',
  'function public.review_manual_payment',
  'function public.active_profile',
  'function public.update_owner_property_details',
  'function public.create_maintenance_from_inspection',
  'policy notifications_update_own on public.notifications',
];

const errors = [];
for (const req of requiredObjects) {
  if (!allSql.toLowerCase().includes(req.toLowerCase())) {
    errors.push(`Missing in migrations: ${req}`);
  }
}

// Ensure src/ no longer selects non-existent inspections.report
const srcFilesToCheck = [
  'src/app/api/reports/inspection/route.ts',
  'src/app/owner/inspections/page.tsx',
  'src/app/agent/dashboard/page.tsx',
  'src/app/agent/assignments/page.tsx',
  'src/app/agent/inspections/page.tsx',
];

for (const rel of srcFilesToCheck) {
  const content = readFileSync(join(process.cwd(), rel), 'utf8');
  if (/\breport\b/.test(content.match(/\.select\([^)]*\)/g)?.join(' ') || '')) {
    errors.push(`Invalid column "report" selected in ${rel}`);
  }
}

// Ensure auth bypasses are completely absent from src/
const authFiles = [
  'src/actions/auth.ts',
  'src/lib/auth.ts',
  'src/middleware.ts',
  'src/components/auth/LoginForm.tsx',
];
for (const rel of authFiles) {
  const content = readFileSync(join(process.cwd(), rel), 'utf8');
  for (const forbidden of ['DEV_ACCOUNTS', 'quickLogin', 'dariya_dev_session=']) {
    if (content.includes(forbidden)) {
      errors.push(`Forbidden auth bypass "${forbidden}" found in ${rel}`);
    }
  }
}

// Never echo the matched text. Historical account helpers must remain offline.
for (const rel of [...authFiles, 'reset-passwords.js', 'seed-admin-users.js', 'verify-login.js']) {
  const content = readFileSync(join(process.cwd(), rel), 'utf8');
  if (/\b(?:password|secretKey|serviceRoleKey)\s*[:=]\s*['"`][^'"`\n]{6,}['"`]|sb_secret_[\w-]{12,}|eyJ[\w-]+\.[\w-]+\.[\w-]+/i.test(content)) {
    errors.push(`Possible embedded credential in ${rel}`);
  }
  if (rel.endsWith('.js') && /\b(fetch|createClient|listUsers|updateUserById)\s*\(/.test(content)) {
    errors.push(`Retired account helper contains network operations in ${rel}`);
  }
}
console.log(`Schema & Security Compatibility Check: ${migrationFiles.length} migrations scanned.`);
if (errors.length) {
  console.error('FAIL:\n' + errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('PASS: All required schema objects, column mappings, and auth checks passed.');
}
