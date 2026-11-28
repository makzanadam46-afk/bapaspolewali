@echo off
title Push Project Absensi BAPAS ke GitHub
echo =========================================================
echo  MENGUNGGAH SOURCE CODE KE GITHUB
echo  Target: https://github.com/makzanadam46-afk/bapaspolewali.git
echo =========================================================
echo.
"C:\Users\makza\AppData\Local\Programs\MinGit\cmd\git.exe" push -u origin main
echo.
if %ERRORLEVEL% EQU 0 (
    echo =========================================================
    echo  BERHASIL! Source code telah berhasil di-push ke GitHub.
    echo =========================================================
) else (
    echo =========================================================
    echo  Terjadi kendala saat push. Pastikan Anda sudah login
    echo  ke akun GitHub Anda atau masukkan Personal Access Token.
    echo =========================================================
)
echo.
pause
