@echo off
setlocal

set "PORT=8000"
set "SITEDIR=%~dp0."
set "CTMOTORS_ENV=development"
set "CTMOTORS_DB_HOST=localhost"
set "CTMOTORS_DB_PORT=3306"
set "CTMOTORS_DB_NAME=myctmotors"
set "CTMOTORS_LOCAL_HOSTS=localhost,127.0.0.1,::1"

set "PHPDIR="
for /d %%D in ("C:\wamp64\bin\php\php*") do set "PHPDIR=%%~fD"

if not defined PHPDIR (
    echo PHP WAMP introuvable dans C:\wamp64\bin\php\
    pause
    exit /b 1
)

if not exist "%PHPDIR%\php.exe" (
    echo Executable PHP introuvable dans "%PHPDIR%".
    pause
    exit /b 1
)

for /f "delims=" %%K in ('"%PHPDIR%\php.exe" -r "echo bin2hex(random_bytes(32));"') do set "CTMOTORS_AUTH_RATE_LIMIT_KEY=%%K"
if not defined CTMOTORS_AUTH_RATE_LIMIT_KEY (
    echo Impossible de generer la cle locale de limitation des connexions.
    pause
    exit /b 1
)

echo Site local : http://127.0.0.1:%PORT%
echo Base MySQL : %CTMOTORS_DB_NAME% sur localhost
echo Le serveur n'est accessible que depuis cet ordinateur.
echo Fermez cette fenetre ou faites Ctrl+C pour l'arreter.
echo.

cd /d "%SITEDIR%"
if exist "%PHPDIR%\phpForApache.ini" (
    "%PHPDIR%\php.exe" -c "%PHPDIR%\phpForApache.ini" -d display_errors=0 -S 127.0.0.1:%PORT% "%~dp0local-router.php"
) else (
    "%PHPDIR%\php.exe" -d display_errors=0 -S 127.0.0.1:%PORT% "%~dp0local-router.php"
)

echo.
echo Le serveur local s'est arrete.
pause
