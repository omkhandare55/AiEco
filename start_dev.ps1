# Launch FastAPI Backend + Vite Frontend in separate PowerShell windows
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting AiEco SLM Backend on http://127.0.0.1:8000 ..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$Root\backend'; if (!(Test-Path .venv)) { python -m venv .venv }; .\.venv\Scripts\Activate.ps1; pip install -r requirements.txt; uvicorn app.main:app --reload --port 8000"

Write-Host "Starting AiEco SLM Frontend on http://localhost:5173 ..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$Root\frontend'; if (!(Test-Path node_modules)) { npm install }; npm run dev"
