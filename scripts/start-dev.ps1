$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $PSScriptRoot
Write-Host "Launching QCTutor Full-Stack Development Servers..." -ForegroundColor Cyan

Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-File", (Join-Path $PSScriptRoot "start-backend.ps1")
Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-File", (Join-Path $PSScriptRoot "start-frontend.ps1")

Write-Host "Backend API: http://localhost:8000/api/v1/health" -ForegroundColor Green
Write-Host "Swagger UI:  http://localhost:8000/docs" -ForegroundColor Green
Write-Host "Frontend UI: http://localhost:3000" -ForegroundColor Green
