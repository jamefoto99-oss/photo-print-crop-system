$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$NodeDir = Join-Path $Root ".tools\node-v22.22.2-win-x64"
$env:Path = "$NodeDir;$env:Path"
Set-Location (Join-Path $Root "client")
& (Join-Path $NodeDir "node.exe") (Join-Path $Root "node_modules\vite\bin\vite.js") "--host" "0.0.0.0"
