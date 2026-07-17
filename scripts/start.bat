@echo off
setlocal
pushd "%~dp0.."

if not exist .venv (
  python -m venv .venv
  call .venv\Scripts\activate
  pip install --upgrade pip
  pip install -r requirements.txt
) else (
  call .venv\Scripts\activate
)

if "%MEDIA_SYNC_HOST%"=="" set MEDIA_SYNC_HOST=0.0.0.0
if "%MEDIA_SYNC_PORT%"=="" set MEDIA_SYNC_PORT=9482

uvicorn app.main:app --host %MEDIA_SYNC_HOST% --port %MEDIA_SYNC_PORT% %*

popd
endlocal
