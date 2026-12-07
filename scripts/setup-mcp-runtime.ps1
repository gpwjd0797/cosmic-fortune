$ErrorActionPreference = "Stop"

$version = "0.13.13"
$expectedSha256 = "b656d0fee47bfac6d2656743c74131b248aaadcfa7359fa0b0c05b07d8ed576a"
$projectRoot = Split-Path -Parent $PSScriptRoot
$runtimeDir = Join-Path $projectRoot ".mcp-runtime"
$archivePath = Join-Path $runtimeDir "uv-x86_64-pc-windows-msvc.zip"
$url = "https://releases.astral.sh/github/uv/releases/download/$version/uv-x86_64-pc-windows-msvc.zip"

New-Item -ItemType Directory -Force -Path $runtimeDir | Out-Null
Invoke-WebRequest -Uri $url -OutFile $archivePath
$actualSha256 = (Get-FileHash -LiteralPath $archivePath -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actualSha256 -ne $expectedSha256) {
  Remove-Item -LiteralPath $archivePath -Force
  throw "uv archive checksum verification failed. No runtime binary was installed."
}

Expand-Archive -LiteralPath $archivePath -DestinationPath $runtimeDir -Force
Remove-Item -LiteralPath $archivePath -Force

$uvxPath = Join-Path $runtimeDir "uvx.exe"
if (-not (Test-Path -LiteralPath $uvxPath -PathType Leaf)) {
  throw "The verified uv archive did not contain uvx.exe."
}

Write-Output "Verified uv $version runtime is ready for the project MCP configuration."
