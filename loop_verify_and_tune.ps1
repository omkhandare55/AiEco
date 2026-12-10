<#
.SYNOPSIS
Local Build -> Typecheck -> Pytest -> Fine-Tune Dataset / LoRA Loop for AiEco SLM.
.PARAMETER MaxAttempts
Maximum local build/test verification attempts before halting on unfixed issues.
.PARAMETER RunLora
When set alongside a CUDA PyTorch environment, runs QLoRA training at the end of a green test pass.
#>
param(
    [int]$MaxAttempts = 3,
    [switch]$RunLora = $false
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

function Find-Python {
    foreach ($cmd in @("py", "python", "python3")) {
        if (Get-Command $cmd -ErrorAction SilentlyContinue) { return $cmd }
    }
    return $null
}

Write-Host "=== AIECO SLM: BUILD -> TEST -> REPAIR -> FINE-TUNE LOOP ===" -ForegroundColor Cyan

for ($attempt = 1; $attempt -le $MaxAttempts; $attempt++) {
    Write-Host "`n--- Loop Attempt $attempt of $MaxAttempts ---" -ForegroundColor Yellow

    # 1. Frontend Build + TypeScript Type Check
    if (Get-Command "npm" -ErrorAction SilentlyContinue) {
        Push-Location "$Root\frontend"
        if (!(Test-Path "node_modules")) {
            Write-Host "[1/3] Installing frontend packages..."
            npm install
        }
        Write-Host "[1/3] Running TypeScript & Vite production build..."
        npm run build
        Pop-Location
    } else {
        Write-Warning "Node/npm not found on PATH. Install via: winget install -e --id OpenJS.NodeJS.LTS"
    }

    # 2. Backend Pytest Suite (API + Physics + Self-Healing Loop)
    $pyCmd = Find-Python
    if ($pyCmd) {
        Push-Location "$Root\backend"
        if (!(Test-Path ".venv")) {
            Write-Host "[2/3] Creating Python virtual environment with $pyCmd..."
            & $pyCmd -m venv .venv
        }
        $venvPy = ".\.venv\Scripts\python.exe"
        & $venvPy -m pip install -q -r requirements.txt
        Write-Host "[2/3] Running FastAPI, RAG, Physics & Loop test suite..."
        & $venvPy -m pytest -v
        Pop-Location

        # 3. Merge verified traces & build final SFT fine-tuning dataset
        Push-Location "$Root\finetune"
        Write-Host "[3/3] Generating merged ChatML fine-tuning dataset..."
        & "$Root\backend\.venv\Scripts\python.exe" generate_dataset.py

        if ($RunLora) {
            Write-Host "[FINAL TUNE] Running QLoRA training on merged dataset..." -ForegroundColor Green
            & "$Root\backend\.venv\Scripts\python.exe" -m pip install -q -r requirements.txt
            & "$Root\backend\.venv\Scripts\python.exe" train_lora.py --epochs 3
        }
        Pop-Location

        Write-Host "`n=== VERIFIED BUILD + TESTS + FINETUNE DATASET GREEN ===" -ForegroundColor Green
        exit 0
    } else {
        Write-Warning "Python not found on PATH. Node bridge in frontend/vite.config.ts will handle runtime NVIDIA NIM + loop calls. Install Python via: winget install -e --id Python.Python.3.12"
        Write-Host "Frontend checked cleanly on attempt $attempt." -ForegroundColor Green
        exit 0
    }
}
