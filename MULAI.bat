@echo off
title RING SATU
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js belum terpasang di komputer ini.
  echo  Unduh versi LTS dari https://nodejs.org lalu pasang, kemudian klik dua kali file ini lagi.
  echo.
  pause
  exit /b 1
)
if not exist "node_modules\ws" (
  echo  Menyiapkan game, sekali saja...
  call npm install --omit=dev --no-audit --no-fund
  if errorlevel 1 (
    echo  Gagal menyiapkan. Cek internet lalu coba lagi.
    pause
    exit /b 1
  )
)
echo  Jendela ini harus tetap terbuka selama main. Tutup jendela ini untuk berhenti.
node server\server.js --buka
pause
