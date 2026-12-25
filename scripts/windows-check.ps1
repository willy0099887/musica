# Run only on the disposable Windows build runner. Install into an isolated path.
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_OS -ne 'Windows') {
  throw 'Installer test requires an isolated GitHub Windows runner.'
}
$releaseDir = Join-Path $PWD 'desktop-release'
New-Item -ItemType Directory -Force -Path $releaseDir | Out-Null
$products = @(Get-ChildItem 'src-tauri/target/release/bundle/nsis/*.exe')
if ($products.Count -ne 1) { throw 'Expected one NSIS installer' }
$setup = Join-Path $releaseDir 'MUSICA-Windows-x64-Setup.exe'
$exe = Join-Path $releaseDir 'MUSICA-Windows-x64.exe'
Copy-Item $products[0].FullName $setup
# Tauri stamps the bundle type into the exe during NSIS packaging. Extract
# the actual payload, then check it against a separate, real installation.
$payload = Join-Path $env:RUNNER_TEMP "musica-payload-$env:GITHUB_RUN_ID"
$null = New-Item -ItemType Directory -Path $payload
& 7z x -y "-o$payload" $setup | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Cannot extract NSIS payload ($LASTEXITCODE)" }
$apps = @(Get-ChildItem -LiteralPath $payload -File -Recurse -Filter musica.exe)
if ($apps.Count -ne 1) { throw "Expected one MUSICA executable, found $($apps.Count)" }
Copy-Item -LiteralPath $apps[0].FullName -Destination $exe
$fromBundle = (Get-FileHash -LiteralPath $apps[0].FullName -Algorithm SHA256).Hash
function Test-Musica([string]$path) {
  $app = Start-Process -FilePath $path -PassThru
  try {
    $limit = (Get-Date).AddSeconds(60)
    do {
      Start-Sleep -Milliseconds 400
      $app.Refresh()
      if ($app.HasExited) { throw "Early exit code $($app.ExitCode)" }
      if ($app.MainWindowHandle -ne 0 -and $app.MainWindowTitle.Contains('我的練習室')) {
        Write-Host "PASS: rendered start page in WebView2: $($app.MainWindowTitle)"
        return
      }
    } while ((Get-Date) -lt $limit)
    throw "Home screen did not render. Window title: $($app.MainWindowTitle)"
  } finally {
    if (!$app.HasExited) {
      $null = $app.CloseMainWindow()
      if (!$app.WaitForExit(12000)) { $app.Kill(); throw 'App did not shut down normally.' }
    }
  }
}
Test-Musica $exe
$dir = Join-Path $env:RUNNER_TEMP 'MUSICA-install-test'
$install = Start-Process -FilePath $setup -ArgumentList "/S /D=$dir" -PassThru
if (!$install.WaitForExit(120000)) { throw 'Installation timed out' }
if ($install.ExitCode -ne 0) { throw "Installer exit $($install.ExitCode)" }
$installed = Join-Path $dir 'musica.exe'
$fromInstall = (Get-FileHash -LiteralPath $installed -Algorithm SHA256).Hash
$standalone = (Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash
if ($fromInstall -ne $fromBundle -or $standalone -ne $fromBundle) {
  throw "EXE mismatch. NSIS: $fromBundle; installed: $fromInstall; standalone: $standalone"
}
Write-Host "PASS: installer payload, installed EXE and standalone EXE match: $fromBundle"
Test-Musica $installed
foreach ($item in @($exe,$setup)) {
  $digest = (Get-FileHash -Algorithm SHA256 $item).Hash.ToLower()
  $name = Split-Path $item -Leaf
  "$digest  $name" | Tee-Object -FilePath (Join-Path $releaseDir 'SHA256SUMS.txt') -Append
  Write-Host "$name $((Get-Item $item).Length) bytes"
}
