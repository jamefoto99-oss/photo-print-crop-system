$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$NodeDir = Join-Path $Root ".tools\node-v22.22.2-win-x64"
$env:Path = "$NodeDir;$env:Path"
Set-Location (Join-Path $Root "server")
& (Join-Path $NodeDir "node.exe") "src\index.js"

