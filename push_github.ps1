$ErrorActionPreference = "Stop"
$RepoUrl = "https://github.com/omkhandare55/AiEco.git"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

Set-Location $Root

if (!(Get-Command "git" -ErrorAction SilentlyContinue)) {
    Write-Error "Git is not installed or not on PATH. Install via: winget install --id Git.Git -e"
    exit 1
}

if (!(Test-Path ".git")) {
    Write-Host "Initializing git repository on branch main..."
    git init -b main
}

Write-Host "Checking staged / untracked files (.env and node_modules are excluded by .gitignore)..."
git add .
git status --short

$pending = git status --porcelain
if ($pending) {
    git commit -m "Initial commit: AiEco SLM hardware workbench & 3D simulator"
} else {
    Write-Host "Working tree clean; using existing commit."
}

$remotes = git remote
if ($remotes -contains "origin") {
    git remote set-url origin $RepoUrl
} else {
    git remote add origin $RepoUrl
}

Write-Host "Pushing branch main to $RepoUrl ..."
git push -u origin main
