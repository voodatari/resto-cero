@echo off
title Resto Cero - descargar musica de Pixabay
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0descargar-musica.ps1" %*
pause
