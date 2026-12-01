@echo off
setlocal
title Ali Hosseini Portfolio
cd /d "%~dp0"

set "PORT=8000"
set "URL=http://localhost:%PORT%/"

where py >nul 2>nul
if %errorlevel%==0 (
    set "PYTHON=py -3"
    goto start_server
)

where python >nul 2>nul
if %errorlevel%==0 (
    set "PYTHON=python"
    goto start_server
)

echo Python was not found on this computer.
echo Install Python 3 from https://www.python.org/downloads/windows/
echo During installation, enable "Add Python to PATH".
echo.
pause
exit /b 1

:start_server
echo Starting Ali Hosseini Portfolio...
echo.
echo Website: %URL%
echo Keep this window open while using the portfolio.
echo Press Ctrl+C to stop the local server.
echo.

start "" "%URL%"
%PYTHON% -m http.server %PORT% --bind 127.0.0.1

echo.
echo Portfolio server stopped.
pause
