@echo off
title Rodeo Scorecard (Floot app, local)
cd /d "%~dp0local-server"

rem ---- Find Node.js (install it with winget if it is missing) ----
for /f "delims=" %%I in ('where node 2^>nul') do if not defined NODE_EXE set "NODE_EXE=%%I"
if not defined NODE_EXE if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "NODE_EXE=%LOCALAPPDATA%\Programs\nodejs\node.exe"
if not defined NODE_EXE if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
if not defined NODE_EXE (
  where winget >nul 2>nul
  if errorlevel 1 (
    echo Node.js is not installed and winget is not available.
    echo Install Node.js LTS from https://nodejs.org, then run this file again.
    pause
    exit /b 1
  )
  echo Node.js was not found. Installing the LTS version...
  winget install --id OpenJS.NodeJS.LTS --exact --silent --accept-package-agreements --accept-source-agreements
  if errorlevel 1 (
    echo Node.js installation failed. Install Node.js LTS from https://nodejs.org, then run this file again.
    pause
    exit /b 1
  )
  if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "NODE_EXE=%LOCALAPPDATA%\Programs\nodejs\node.exe"
  if not defined NODE_EXE if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
  if not defined NODE_EXE (
    echo Node.js was installed, but this window could not find node.exe.
    echo Close this window and run this file again.
    pause
    exit /b 1
  )
)
for %%I in ("%NODE_EXE%") do set "NODE_DIR=%%~dpI"
set "NPM_CLI=%NODE_DIR%node_modules\npm\bin\npm-cli.js"

rem ---- Install the packages the first time (and when package.json changes) ----
set "NEED_INSTALL="
if not exist "node_modules\.rodeo-stamp" set "NEED_INSTALL=1"
if not defined NEED_INSTALL fc /b package.json "node_modules\.rodeo-stamp" >nul 2>nul || set "NEED_INSTALL=1"
if defined NEED_INSTALL (
  echo Getting the app's packages ^(first run only, needs internet^)...
  if exist "%NPM_CLI%" (
    "%NODE_EXE%" "%NPM_CLI%" install --no-audit --no-fund
  ) else (
    call npm install --no-audit --no-fund
  )
  if errorlevel 1 (
    echo The packages could not be installed. Check the internet connection and run this file again.
    pause
    exit /b 1
  )
  copy /y package.json "node_modules\.rodeo-stamp" >nul
)

rem ---- Build the app from the code in this folder, then start it ----
"%NODE_EXE%" build.mjs
if errorlevel 1 (
  echo The app could not be built. See the message above.
  pause
  exit /b 1
)
"%NODE_EXE%" dist\server.mjs
if errorlevel 1 pause
