# Final Comprehensive Comparison
Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  🔍 Final Code Alignment Check" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

$admin = "d:\multi-SaaS Awin frontend\Aucwin-admin\src"
$main = "d:\multi-SaaS Awin frontend\AucwinmainSoftware\src"

$allGood = $true

# 1. Check Pages
Write-Host "📄 Pages Comparison:" -ForegroundColor Yellow
$adminPages = @(Get-ChildItem "$admin\pages" -File | Select-Object -ExpandProperty Name | Sort-Object)
$mainPages = @(Get-ChildItem "$main\pages" -File | Select-Object -ExpandProperty Name | Sort-Object)

$missingPages = $adminPages | Where-Object { $mainPages -notcontains $_ -and $_ -ne "Login.jsx" }
$extraPages = $mainPages | Where-Object { $adminPages -notcontains $_ -and $_ -notin @("AutoLogin.jsx", "HelpSupport.jsx") }

if ($missingPages) {
    Write-Host "   ❌ Missing pages:" -ForegroundColor Red
    $missingPages | ForEach-Object { Write-Host "      - $_" -ForegroundColor Red }
    $allGood = $false
} else {
    Write-Host "   ✅ All pages present" -ForegroundColor Green
}

if ($extraPages) {
    Write-Host "   ⚠️  Extra pages (OK if intentional):" -ForegroundColor Yellow
    $extraPages | ForEach-Object { Write-Host "      - $_" -ForegroundColor Yellow }
}

# 2. Check Lib Files
Write-Host "`n📚 Lib Files Comparison:" -ForegroundColor Yellow
$adminLib = @(Get-ChildItem "$admin\lib" -File | Select-Object -ExpandProperty Name | Sort-Object)
$mainLib = @(Get-ChildItem "$main\lib" -File | Select-Object -ExpandProperty Name | Sort-Object)

$missingLib = $adminLib | Where-Object { $mainLib -notcontains $_ }
if ($missingLib) {
    Write-Host "   ❌ Missing lib files:" -ForegroundColor Red
    $missingLib | ForEach-Object { Write-Host "      - $_" -ForegroundColor Red }
    $allGood = $false
} else {
    Write-Host "   ✅ All lib files present" -ForegroundColor Green
}

# 3. Check API Functions
Write-Host "`n🔌 API Functions Check:" -ForegroundColor Yellow
$apiFile = "$main\lib\api.js"
$requiredAPIs = @(
    'getLeadStages',
    'createLeadStage',
    'updateLeadStage',
    'deleteLeadStage',
    'reorderLeadStages',
    'getMasters',
    'createMaster',
    'updateMaster',
    'deleteMaster',
    'reorderMasters',
    'getAgentOutreachReport',
    'getTeamCalls',
    'getMyCalls',
    'getDataSources',
    'impersonate'
)

$apiContent = Get-Content $apiFile -Raw
$missingAPIs = @()
foreach ($api in $requiredAPIs) {
    if ($apiContent -notmatch "export const $api") {
        $missingAPIs += $api
    }
}

if ($missingAPIs) {
    Write-Host "   ❌ Missing API functions:" -ForegroundColor Red
    $missingAPIs | ForEach-Object { Write-Host "      - $_" -ForegroundColor Red }
    $allGood = $false
} else {
    Write-Host "   ✅ All required API functions present" -ForegroundColor Green
}

# 4. Check Navigation Modules
Write-Host "`n🧩 Navigation Modules Check:" -ForegroundColor Yellow
$modulesFile = "$main\lib\modules.js"
$modulesContent = Get-Content $modulesFile -Raw

$requiredModules = @(
    'data-sources',
    'stages',
    'lead-sources',
    'designations',
    'followup-types',
    'reports',
    'my-calls',
    'team',
    'companies'
)

$missingModules = @()
foreach ($mod in $requiredModules) {
    if ($modulesContent -notmatch [regex]::Escape("key: `"$mod`"")) {
        $missingModules += $mod
    }
}

if ($missingModules) {
    Write-Host "   ❌ Missing navigation modules:" -ForegroundColor Red
    $missingModules | ForEach-Object { Write-Host "      - $_" -ForegroundColor Red }
    $allGood = $false
} else {
    Write-Host "   ✅ All navigation modules present" -ForegroundColor Green
}

# 5. Check Routes
Write-Host "`n🛣️  Routes Check:" -ForegroundColor Yellow
$appFile = "$main\App.jsx"
$appContent = Get-Content $appFile -Raw

$requiredRoutes = @(
    'path="data-sources"',
    'path="stages"',
    'path="reports"',
    'path="my-calls"',
    'path="masters/lead-sources"',
    'path="masters/designations"',
    'path="masters/followup-types"'
)

$missingRoutes = @()
foreach ($route in $requiredRoutes) {
    if ($appContent -notmatch [regex]::Escape($route)) {
        $missingRoutes += $route
    }
}

if ($missingRoutes) {
    Write-Host "   ❌ Missing routes:" -ForegroundColor Red
    $missingRoutes | ForEach-Object { Write-Host "      - $_" -ForegroundColor Red }
    $allGood = $false
} else {
    Write-Host "   ✅ All routes present" -ForegroundColor Green
}

# 6. Check Auth Features
Write-Host "`n🔐 Auth Features Check:" -ForegroundColor Yellow
$authFile = "$main\lib\auth.jsx"
$authContent = Get-Content $authFile -Raw

$requiredAuthFeatures = @('impersonating', 'loginAs', 'stopImpersonating')
$missingAuthFeatures = @()
foreach ($feature in $requiredAuthFeatures) {
    if ($authContent -notmatch $feature) {
        $missingAuthFeatures += $feature
    }
}

if ($missingAuthFeatures) {
    Write-Host "   ❌ Missing auth features:" -ForegroundColor Red
    $missingAuthFeatures | ForEach-Object { Write-Host "      - $_" -ForegroundColor Red }
    $allGood = $false
} else {
    Write-Host "   ✅ All auth features present (impersonation)" -ForegroundColor Green
}

# 7. Check Layout
Write-Host "`n🎨 Layout Check:" -ForegroundColor Yellow
$layoutFile = "$main\components\Layout.jsx"
$layoutContent = Get-Content $layoutFile -Raw

if ($layoutContent -match "SectionLabel" -and $layoutContent -match "MASTERS" -and $layoutContent -match "impersonating") {
    Write-Host "   ✅ Layout properly structured with admin sections" -ForegroundColor Green
} else {
    Write-Host "   ❌ Layout missing proper structure" -ForegroundColor Red
    $allGood = $false
}

# Final Summary
Write-Host "`n========================================" -ForegroundColor Cyan
if ($allGood) {
    Write-Host "  ✅ ALL CHECKS PASSED!" -ForegroundColor Green
    Write-Host "========================================`n" -ForegroundColor Cyan
    
    Write-Host "🎉 Both projects are now aligned!" -ForegroundColor Green
    Write-Host "`n📌 Key Differences (as intended):" -ForegroundColor Cyan
    Write-Host "   1. AucwinmainSoftware has AutoLogin.jsx for multi-tenant" -ForegroundColor Yellow
    Write-Host "   2. AucwinmainSoftware has HelpSupport.jsx" -ForegroundColor Yellow
    Write-Host "   3. Login.jsx has workspace selection in AucwinmainSoftware" -ForegroundColor Yellow
    Write-Host "`n✨ Ready to run: npm run dev" -ForegroundColor Green
} else {
    Write-Host "  ❌ SOME ISSUES FOUND" -ForegroundColor Red
    Write-Host "========================================`n" -ForegroundColor Cyan
    Write-Host "⚠️  Please review the issues above" -ForegroundColor Yellow
}

Write-Host ""
