@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
powershell.exe -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; $listener=Get-NetTCPConnection -State Listen -LocalPort 8080 -ErrorAction SilentlyContinue; $found=$false; foreach($item in $listener){$proc=Get-CimInstance Win32_Process -Filter ('ProcessId='+$item.OwningProcess); if($proc.Name -eq 'python.exe' -and $proc.CommandLine -match '\-m\s+app\.telefon\s*$'){Stop-Process -Id $proc.ProcessId; $found=$true}}; if($found){Write-Host 'Am oprit catalogul pentru telefon.'}else{Write-Host 'Catalogul pentru telefon nu este pornit.'}"
pause
