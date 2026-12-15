@echo off
chcp 65001 >nul
title Olhar Amigo - Iniciar Programa
cd /d "%~dp0"
echo A iniciar o Olhar Amigo no navegador...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1"
