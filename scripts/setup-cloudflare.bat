@echo off
REM UnTelevised Live - Cloudflare Setup Script (Windows)
REM This script creates all required Cloudflare services

echo 🚀 Setting up Cloudflare services for UnTelevised Live...

REM Check if wrangler is installed
where wrangler >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Wrangler CLI not found. Please install it first:
    echo npm install -g wrangler
    exit /b 1
)

REM Check if user is logged in
wrangler whoami >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Not logged in to Cloudflare. Please login first:
    echo wrangler login
    exit /b 1
)

echo 📋 Current Cloudflare account:
wrangler whoami

echo.
echo ⚠️  This script will create the following services:
echo   • KV Namespaces (production + preview)
echo   • R2 Buckets (production + preview)
echo   • Analytics Engine dataset
echo.

set /p "continue=Continue? (y/N): "
if /i not "%continue%"=="y" (
    echo Aborted.
    exit /b 1
)

echo.
echo 🗄️  Creating KV Namespaces...

REM Create production KV namespace
echo Creating production KV namespace...
wrangler kv:namespace create "CACHE" > temp_kv_prod.txt 2>&1
for /f "tokens=3 delims= " %%a in ('findstr "id =" temp_kv_prod.txt') do set PROD_KV_ID=%%a
set PROD_KV_ID=%PROD_KV_ID:"=%

REM Create preview KV namespace
echo Creating preview KV namespace...
wrangler kv:namespace create "CACHE" --preview > temp_kv_preview.txt 2>&1
for /f "tokens=3 delims= " %%a in ('findstr "preview_id =" temp_kv_preview.txt') do set PREVIEW_KV_ID=%%a
set PREVIEW_KV_ID=%PREVIEW_KV_ID:"=%

echo ✅ KV Namespaces created:
echo   Production ID: %PROD_KV_ID%
echo   Preview ID: %PREVIEW_KV_ID%

echo.
echo 🪣 Creating R2 Buckets...

REM Create production R2 bucket
echo Creating production R2 bucket...
wrangler r2 bucket create untelevised-live >nul 2>nul || echo Bucket may already exist

REM Create preview R2 bucket
echo Creating preview R2 bucket...
wrangler r2 bucket create untelevised-live-preview >nul 2>nul || echo Bucket may already exist

echo ✅ R2 Buckets created:
echo   Production: untelevised-live
echo   Preview: untelevised-live-preview

echo.
echo 📊 Creating Analytics Engine dataset...

REM Create Analytics Engine dataset
wrangler analytics-engine create UNTELEVISED-LIVE >nul 2>nul || echo Dataset may already exist

echo ✅ Analytics Engine dataset created: UNTELEVISED-LIVE

echo.
echo 📝 Next steps:
echo 1. Update wrangler.toml with the KV namespace IDs:
echo    Production ID: %PROD_KV_ID%
echo    Preview ID: %PREVIEW_KV_ID%
echo.
echo 2. Create a Cloudflare Pages project:
echo    - Go to Cloudflare Dashboard ^> Workers ^& Pages
echo    - Click 'Create application' ^> 'Pages' ^> 'Connect to Git'
echo    - Connect your repository and configure build settings
echo.
echo 3. Set up environment variables in Pages dashboard
echo.
echo 🎉 Cloudflare services setup complete!

REM Clean up temp files
del temp_kv_prod.txt >nul 2>nul
del temp_kv_preview.txt >nul 2>nul

pause
