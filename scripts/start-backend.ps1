$ErrorActionPreference = "Stop"
$BackendDir = Join-Path $PSScriptRoot "..\backend"
Set-Location $BackendDir

if (-not (Test-Path ".venv\Scripts\python.exe")) {
    Write-Host "Creating Python virtual environment..." -ForegroundColor Cyan
    python -m venv --system-site-packages .venv
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt
}

Write-Host "Starting QCTutor FastAPI + Qiskit Backend on http://localhost:8000 ..." -ForegroundColor Green
Write-Host "Swagger Docs available at http://localhost:8000/docs" -ForegroundColor Cyan
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
