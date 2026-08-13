# Fix Ollama 403 CORS for NoteMind (Windows)
# Run in PowerShell: .\scripts\setup-ollama.ps1

$ErrorActionPreference = 'Stop'
$origins = 'chrome-extension://*'

Write-Host 'Setting OLLAMA_ORIGINS for current user...' -ForegroundColor Cyan
[Environment]::SetEnvironmentVariable('OLLAMA_ORIGINS', $origins, 'User')

$ollamaExe = Join-Path $env:LOCALAPPDATA 'Programs\Ollama\ollama.exe'
if (-not (Test-Path $ollamaExe)) {
  Write-Host "Ollama not found at $ollamaExe" -ForegroundColor Red
  Write-Host 'Install from https://ollama.com/download then run this script again.'
  exit 1
}

Write-Host 'Stopping Ollama (required so it picks up the new env var)...' -ForegroundColor Cyan
Get-Process -Name 'ollama', 'ollama app' -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 2

Write-Host 'Starting Ollama...' -ForegroundColor Cyan
$env:OLLAMA_ORIGINS = $origins
Start-Process -FilePath $ollamaExe -ArgumentList 'serve' -WindowStyle Hidden
Start-Process -FilePath (Join-Path (Split-Path $ollamaExe) 'ollama app.exe') -ErrorAction SilentlyContinue

Write-Host 'Waiting for Ollama API...' -ForegroundColor Cyan
$tags = $null
for ($i = 0; $i -lt 12; $i++) {
  Start-Sleep -Seconds 2
  try {
    $tags = Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/tags' -TimeoutSec 5
    break
  } catch {
    if ($i -eq 11) {
      Write-Host "Ollama did not respond: $($_.Exception.Message)" -ForegroundColor Yellow
      Write-Host 'Open Ollama from the Start menu, wait until it is running, then reload NoteMind.'
      exit 1
    }
  }
}

Write-Host "Ollama is running. Models: $($tags.models.name -join ', ')" -ForegroundColor Green

Write-Host 'Checking Chrome extension CORS...' -ForegroundColor Cyan
$headers = @{
  Origin         = 'chrome-extension://notemind-setup-test'
  'Content-Type' = 'application/json'
}
$body = '{"model":"__cors_probe__","messages":[{"role":"user","content":"x"}],"stream":false}'
try {
  Invoke-WebRequest -Uri 'http://127.0.0.1:11434/api/chat' -Method POST -Headers $headers -Body $body -UseBasicParsing | Out-Null
  Write-Host 'CORS check: unexpected success' -ForegroundColor Yellow
} catch {
  $status = [int]$_.Exception.Response.StatusCode
  if ($status -eq 404) {
    Write-Host 'CORS is configured correctly for Chrome extensions.' -ForegroundColor Green
  } elseif ($status -eq 403) {
    Write-Host 'CORS still blocked (403). Quit Ollama from the system tray manually, reopen it, run this script again.' -ForegroundColor Red
    exit 1
  } else {
    Write-Host "CORS probe returned HTTP $status (expected 404)." -ForegroundColor Yellow
  }
}

if ($tags.models.name -notcontains 'llama3.2:latest' -and $tags.models.name -notcontains 'llama3.2') {
  Write-Host 'Pulling llama3.2 (one-time download)...' -ForegroundColor Cyan
  & $ollamaExe pull llama3.2
}

Write-Host ''
Write-Host 'Done. Reload NoteMind in chrome://extensions, then try recording again.' -ForegroundColor Green
