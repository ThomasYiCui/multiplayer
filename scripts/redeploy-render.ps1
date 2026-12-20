<#
.SYNOPSIS
    Triggers a Render redeploy using RENDER_DEPLOY_HOOK_URL from environment or local .env.
#>
param(
    [switch]$ClearCache
)

$ErrorActionPreference = 'Stop'

$hookUrl = $env:RENDER_DEPLOY_HOOK_URL
$repoRoot = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $repoRoot '.env'

if (-not $hookUrl -and (Test-Path $envFile)) {
    foreach ($line in Get-Content $envFile) {
        $trimmed = $line.Trim()
        if (-not $trimmed -or $trimmed.StartsWith('#')) { continue }
        if ($trimmed -match '^RENDER_DEPLOY_HOOK_URL\s*=\s*(.+)$') {
            $hookUrl = $Matches[1].Trim().Trim('"').Trim("'")
            break
        }
    }
}

if (-not $hookUrl) {
    Write-Host '[Render] No RENDER_DEPLOY_HOOK_URL found in environment or .env.' -ForegroundColor Yellow
    Write-Host 'Add RENDER_DEPLOY_HOOK_URL=https://api.render.com/deploy/srv-... to .env, or enable Auto-Deploy in Render Settings.'
    exit 0
}

if ($ClearCache) {
    $sep = if ($hookUrl -match '\?') { '&' } else { '?' }
    $hookUrl = "$hookUrl${sep}clearCache=clear"
}

Write-Host '[Render] Triggering redeploy...' -ForegroundColor Cyan
$response = Invoke-RestMethod -Method Post -Uri $hookUrl -TimeoutSec 20
Write-Host '[Render] Deploy triggered successfully!' -ForegroundColor Green
if ($response -and $response.deploy -and $response.deploy.id) {
    Write-Host "[Render] Deploy ID: $($response.deploy.id)" -ForegroundColor Green
}
