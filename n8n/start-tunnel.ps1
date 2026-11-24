# Jalankan Cloudflare Quick Tunnel ke n8n lokal, lalu tulis URL barunya ke .env.local.
# Pemakaian: powershell -ExecutionPolicy Bypass -File n8n\start-tunnel.ps1
$root = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $root ".env.local"
$log = Join-Path $env:TEMP "cloudflared-n8n.log"
Remove-Item $log -ErrorAction SilentlyContinue

$proc = Start-Process cloudflared -ArgumentList "tunnel --url http://localhost:5678" `
  -RedirectStandardError $log -NoNewWindow -PassThru

$url = $null
for ($i = 0; $i -lt 40 -and -not $url; $i++) {
  Start-Sleep -Milliseconds 500
  if (Test-Path $log) {
    $m = Select-String -Path $log -Pattern "https://[a-z0-9-]+\.trycloudflare\.com" | Select-Object -First 1
    if ($m) { $url = $m.Matches[0].Value }
  }
}
if (-not $url) { Write-Host "Gagal mendapat URL tunnel. Cek $log"; exit 1 }

$line = "N8N_WEBHOOK_URL=$url/webhook/sus-assessment"
$content = Get-Content $envFile -Raw
if ($content -match "(?m)^N8N_WEBHOOK_URL=.*$") { $content = $content -replace "(?m)^N8N_WEBHOOK_URL=.*$", $line }
else { $content = $content.TrimEnd() + "`r`n$line`r`n" }
Set-Content $envFile $content -NoNewline

Write-Host ""
Write-Host "URL tunnel      : $url"
Write-Host "Webhook aplikasi: $url/webhook/sus-assessment (sudah ditulis ke .env.local)"
Write-Host "Webhook predict : $url/webhook/predict"
Write-Host ""
Write-Host "Langkah berikutnya:"
Write-Host "1. Jalankan n8n dengan: `$env:WEBHOOK_URL='$url/'; n8n start"
Write-Host "2. Restart pnpm dev"
Write-Host "Tekan Ctrl+C untuk menghentikan tunnel."
Wait-Process -Id $proc.Id
