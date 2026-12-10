@echo off
cd /d "%~dp0"

if not exist "node_modules" (
  echo Installing dependencies...
  call npm install
)

set PORT=3050
echo Starting SafiraFx on http://localhost:%PORT% ...
start "" "http://localhost:%PORT%/admin/login"
node server.js
pause
