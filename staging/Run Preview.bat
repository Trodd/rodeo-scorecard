@echo off
title Rodeo Scorecard (Floot) preview
cd /d "%~dp0"
rem Opens the look-alike preview of the Floot app in your web browser.
rem The real app runs on Floot: https://rodeoscoreboard.floot.app
set "NODE_EXE="
where node >nul 2>nul
if not errorlevel 1 set "NODE_EXE=node"
if not defined NODE_EXE if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "NODE_EXE=%LOCALAPPDATA%\Programs\nodejs\node.exe"
if not defined NODE_EXE if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
if defined NODE_EXE (
  "%NODE_EXE%" --no-warnings test\build-preview.mjs
  if errorlevel 1 echo Could not refresh the print code. Opening the preview as it is.
)
if not exist "preview.html" (
  echo preview.html is missing from this folder.
  pause
  exit /b 1
)
start "" "preview.html"
