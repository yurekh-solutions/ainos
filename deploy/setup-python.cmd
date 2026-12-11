@echo off
REM One-time preparation of the two Python side services.
REM Double-click this file once. It is safe to run again later.
title AINOS - prepare Python services
cd /d "%~dp0.."

echo [1/4] Creating environment for the GST scraper...
if not exist ".venv-gst\Scripts\python.exe" python -m venv .venv-gst
if not exist ".venv-gst\Scripts\python.exe" goto :failed

echo [2/4] Installing GST scraper packages...
".venv-gst\Scripts\python.exe" -m pip install --quiet --disable-pip-version-check -r gst-scraper\requirements.txt
if errorlevel 1 goto :failed

echo [3/4] Creating environment for the template extractor...
if not exist ".venv-extract\Scripts\python.exe" python -m venv .venv-extract
if not exist ".venv-extract\Scripts\python.exe" goto :failed

echo [4/4] Installing template extractor packages...
".venv-extract\Scripts\python.exe" -m pip install --quiet --disable-pip-version-check -r template-extractor\requirements.txt
if errorlevel 1 goto :failed

echo.
echo Python services are ready.
echo Next: run start-all.cmd
pause
exit /b 0

:failed
echo.
echo Something failed above. Read the last red line, fix it, then run this file again.
pause
exit /b 1
