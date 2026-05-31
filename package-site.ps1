param(
  [string]$OutputDir = "dist",
  [string]$ZipName = "site-share.zip"
)

$ErrorActionPreference = "Stop"

$root = $PSScriptRoot
$dist = Join-Path $root $OutputDir
$zipPath = Join-Path $dist $ZipName
$stage = Join-Path $dist "site"

if (Test-Path $stage) {
  Remove-Item -LiteralPath $stage -Recurse -Force
}

New-Item -ItemType Directory -Force -Path $stage | Out-Null

$items = @(
  "index.html",
  "styles.css",
  "script.js",
  "assets",
  "README.md",
  "DEPLOY.md",
  ".nojekyll",
  "netlify.toml",
  "vercel.json"
)

foreach ($item in $items) {
  $source = Join-Path $root $item
  if (Test-Path $source) {
    Copy-Item -LiteralPath $source -Destination $stage -Recurse -Force
  }
}

if (Test-Path $zipPath) {
  Remove-Item -LiteralPath $zipPath -Force
}

Compress-Archive -Path (Join-Path $stage "*") -DestinationPath $zipPath -Force

Write-Host "Share package created:"
Write-Host $zipPath
