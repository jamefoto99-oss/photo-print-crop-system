$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$NodeDir = Join-Path $Root ".tools\node-v22.22.2-win-x64"
$env:Path = "$NodeDir;$env:Path"
Set-Location $Root
& (Join-Path $NodeDir "npm.cmd") run dev
