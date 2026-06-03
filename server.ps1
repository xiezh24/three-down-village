param(
  [int]$Port = 8080,
  [string]$Root = $PSScriptRoot
)

$ErrorActionPreference = "Stop"

$serverScript = Join-Path $PSScriptRoot "server.js"
if (-not (Test-Path $serverScript)) {
  throw "server.js not found: $serverScript"
}

node $serverScript --port $Port
