# Run from a disposable local Supabase stack only. Never display CLI credentials.
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
  $env:SUPABASE_TELEMETRY_DISABLED = '1'
  $config = Get-Content supabase/config.jsonc -Raw | ConvertFrom-Json
  if ($config.project_id -ne 'dariya-p2-disposable-01a2c258') {throw 'Unexpected project'}
  $settings = @{}
  $cli = if ($IsLinux -or $IsMacOS) { './node_modules/.bin/supabase' } else { './node_modules/.bin/supabase.cmd' }
  $lines = & $cli status -o env 2>$null
  if ($LASTEXITCODE -ne 0) {throw 'Local stack unavailable'}
  foreach ($line in $lines) {
    if ($line -match '^([A-Z_]+)="?([^"]+)"?$') { $settings[$Matches[1]]=$Matches[2] }
  }
  if ($settings.API_URL -ne 'http://127.0.0.1:54321') {throw 'Expected local API only'}
  $env:TEST_SUPABASE_URL = $settings.API_URL
  $env:TEST_SUPABASE_ANON_KEY = $settings.ANON_KEY
  $env:TEST_SUPABASE_SECRET_KEY = $settings.SERVICE_ROLE_KEY
  $env:TEST_SUPABASE_DISPOSABLE = 'yes'
  node ../../tests/rls-integration.mjs
  if ($LASTEXITCODE -ne 0) {throw 'Live checks did not pass'}
  if ($env:DARIYA_BROWSER_TESTS -eq '1') {
    if ($env:GITHUB_ACTIONS -ne 'true') {throw 'Browser fixtures require an isolated runner'}
    $env:NEXT_PUBLIC_SUPABASE_URL = $env:TEST_SUPABASE_URL
    $env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = $env:TEST_SUPABASE_ANON_KEY
    $env:SUPABASE_SECRET_KEY = $env:TEST_SUPABASE_SECRET_KEY
    $env:NEXT_PUBLIC_SITE_URL = 'http://127.0.0.1:3000'
    Set-Location ../..
    npm run build
    if ($LASTEXITCODE -ne 0) { throw 'Isolated build failed' }
    node tools/visual/workflows.cjs
    if ($LASTEXITCODE -ne 0) { throw 'Browser checks failed' }
  }
} finally {
  Remove-Item Env:TEST_SUPABASE_URL,Env:TEST_SUPABASE_ANON_KEY,Env:TEST_SUPABASE_SECRET_KEY,Env:TEST_SUPABASE_DISPOSABLE -ErrorAction SilentlyContinue
  Pop-Location
}
