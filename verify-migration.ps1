# Migration Verification Script
Write-Host "🔍 Verifying Migration from Aucwin-admin to AucwinmainSoftware`n" -ForegroundColor Cyan

$errors = @()
$warnings = @()

# Check pages
Write-Host "📄 Checking Pages..." -ForegroundColor Yellow
$requiredPages = @('DataSources.jsx', 'Masters.jsx', 'MyCalls.jsx', 'Reports.jsx', 'Stages.jsx')
$pagesPath = ".\src\pages"

foreach ($page in $requiredPages) {
    if (Test-Path (Join-Path $pagesPath $page)) {
        Write-Host "   ✅ $page" -ForegroundColor Green
    } else {
        Write-Host "   ❌ $page MISSING" -ForegroundColor Red
        $errors += "$page not found"
    }
}

# Check API functions
Write-Host "`n🔌 Checking API Functions..." -ForegroundColor Yellow
$apiFile = ".\src\lib\api.js"
$requiredFunctions = @(
    'getLeadStages',
    'createLeadStage',
    'updateLeadStage',
    'reorderLeadStages',
    'deleteLeadStage',
    'getMasters',
    'createMaster',
    'updateMaster',
    'reorderMasters',
    'deleteMaster',
    'getAgentOutreachReport',
    'getTeamCalls',
    'getMyCalls',
    'getDataSources'
)

$apiContent = Get-Content $apiFile -Raw
foreach ($func in $requiredFunctions) {
    if ($apiContent -match "export const $func") {
        Write-Host "   ✅ $func" -ForegroundColor Green
    } else {
        Write-Host "   ❌ $func MISSING" -ForegroundColor Red
        $errors += "$func not exported in api.js"
    }
}

# Check routes in App.jsx
Write-Host "`n🛣️  Checking Routes..." -ForegroundColor Yellow
$appFile = ".\src\App.jsx"
$appContent = Get-Content $appFile -Raw
$requiredRoutes = @(
    'path="reports"',
    'path="data-sources"',
    'path="stages"',
    'path="masters/lead-sources"',
    'path="masters/designations"',
    'path="masters/followup-types"',
    'path="my-calls"'
)

foreach ($route in $requiredRoutes) {
    if ($appContent -match [regex]::Escape($route)) {
        Write-Host "   ✅ $route" -ForegroundColor Green
    } else {
        Write-Host "   ❌ $route MISSING" -ForegroundColor Red
        $errors += "Route $route not found in App.jsx"
    }
}

# Check modules.js
Write-Host "`n🧩 Checking Navigation Modules..." -ForegroundColor Yellow
$modulesFile = ".\src\lib\modules.js"
$modulesContent = Get-Content $modulesFile -Raw
$requiredModules = @('Database', 'Tags', 'BadgeCheck', 'Repeat', 'Phone')

foreach ($module in $requiredModules) {
    if ($modulesContent -match $module) {
        Write-Host "   ✅ $module icon" -ForegroundColor Green
    } else {
        Write-Host "   ⚠️  $module icon MISSING" -ForegroundColor Yellow
        $warnings += "$module icon not imported in modules.js"
    }
}

# Summary
Write-Host "`n" -NoNewline
Write-Host "=" -NoNewline -ForegroundColor Cyan
Write-Host " VERIFICATION SUMMARY " -NoNewline -ForegroundColor White
Write-Host ("=" * 50) -ForegroundColor Cyan

if ($errors.Count -eq 0 -and $warnings.Count -eq 0) {
    Write-Host "`n✅ All checks passed! Migration is complete." -ForegroundColor Green
    Write-Host "`nNext steps:" -ForegroundColor Cyan
    Write-Host "   1. Run: npm run dev" -ForegroundColor White
    Write-Host "   2. Login with workspace: test" -ForegroundColor White
    Write-Host "   3. Email: inairaah@gmail.com" -ForegroundColor White
    Write-Host "   4. Password: Hello@123" -ForegroundColor White
} else {
    if ($errors.Count -gt 0) {
        Write-Host "`n❌ Found $($errors.Count) error(s):" -ForegroundColor Red
        foreach ($err in $errors) {
            Write-Host "   • $err" -ForegroundColor Red
        }
    }
    if ($warnings.Count -gt 0) {
        Write-Host "`n⚠️  Found $($warnings.Count) warning(s):" -ForegroundColor Yellow
        foreach ($warn in $warnings) {
            Write-Host "   • $warn" -ForegroundColor Yellow
        }
    }
}

Write-Host ""
