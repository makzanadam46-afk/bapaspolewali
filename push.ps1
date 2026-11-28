Write-Host "=========================================================" -ForegroundColor Cyan
Write-Host " MENGUNGGAH KODE KE GITHUB: bapaspolewali" -ForegroundColor Cyan
Write-Host "=========================================================" -ForegroundColor Cyan
Write-Host ""

$git = "C:\Users\makza\AppData\Local\Programs\MinGit\cmd\git.exe"
& $git push -u origin main

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "BERHASIL! Source code telah terunggah ke GitHub." -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "Jika diminta login, silakan masukkan username & Personal Access Token GitHub Anda." -ForegroundColor Yellow
}
