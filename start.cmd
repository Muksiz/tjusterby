@echo off
rem Tjusterby Tycoon: double-click to install what is missing, start the dev server and open the game.
cd /d "%~dp0"

where bun >nul 2>nul
if errorlevel 1 (
  echo Bun is not installed. Install it with:
  echo.
  echo     winget install Oven-sh.Bun
  echo.
  echo or see https://bun.sh, then open a new window and run start.cmd again.
  pause
  exit /b 1
)

echo Installing dependencies...
call bun install
if errorlevel 1 (
  echo bun install failed.
  pause
  exit /b 1
)

echo Starting Tjusterby Tycoon. Close this window to stop it.
call bun run dev --open
if errorlevel 1 pause
