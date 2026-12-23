@echo off
setlocal enabledelayedexpansion

echo === CASE ZERO Git Sync ===
git status -s

set /p COMMIT_MSG="Enter commit message (leave blank for timestamped update): "
if "%COMMIT_MSG%"=="" (
  for /f "tokens=1-4 delims=/ " %%a in ('date /t') do set CUR_DATE=%%d-%%b-%%c
  for /f "tokens=1-2 delims=: " %%a in ('time /t') do set CUR_TIME=%%a:%%b
  set COMMIT_MSG=chore: CASE ZERO sync !CUR_DATE! !CUR_TIME!
)

git add -A
if errorlevel 1 (
  echo Failed to stage changes.
  exit /b 1
)

git commit -m "%COMMIT_MSG%"
if errorlevel 1 (
  echo Nothing to commit or commit failed.
  exit /b 1
)

git push origin main
if errorlevel 1 (
  echo Push to origin main failed.
  exit /b 1
)

echo === Sync Complete ===
endlocal
