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
Copy-Item 'src-tauri/target/release/musica.exe' $exe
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
if ((Get-FileHash $installed).Hash -ne (Get-FileHash $exe).Hash) { throw 'Installed EXE differs from standalone EXE.' }
Test-Musica $installed
foreach ($item in @($exe,$setup)) {
  $digest = (Get-FileHash -Algorithm SHA256 $item).Hash.ToLower()
  $name = Split-Path $item -Leaf
  "$digest  $name" | Tee-Object -FilePath (Join-Path $releaseDir 'SHA256SUMS.txt') -Append
  Write-Host "$name $((Get-Item $item).Length) bytes"
}
