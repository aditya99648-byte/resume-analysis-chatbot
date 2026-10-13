@echo off
title Resume Analyzer Dashboard
cd /d "%~dp0"

set "BUNDLED_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"

echo Starting Resume Analyzer Dashboard...
echo.
echo Keep this window open while using http://localhost:3000
echo Press Ctrl+C in this window to stop the server.
echo.

start "" "http://localhost:3000"

if exist "%BUNDLED_NODE%" (
  "%BUNDLED_NODE%" server.js
) else (
  node server.js
)

pause
