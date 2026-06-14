@echo off
echo ================================================
echo   GUARDIAN AI - Quick Setup Script
echo ================================================
echo.

:: Check if Docker is running
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker is not running. Please start Docker Desktop first.
    pause
    exit /b 1
)

echo [1/5] Starting PostgreSQL and Redis...
docker run -d -p 5432:5432 -e POSTGRES_DB=guardian_ai -e POSTGRES_PASSWORD=postgres --name guardian-postgres postgres:16-alpine 2>nul
docker run -d -p 6379:6379 --name guardian-redis redis:7-alpine 2>nul
echo       Done.
echo.

echo [2/5] Waiting for PostgreSQL to be ready...
timeout /t 5 /nobreak >nul
echo       Done.
echo.

echo [3/5] Building and running backend...
cd backend
dotnet restore GuardianAI.Api\GuardianAI.Api.csproj
if %errorlevel% neq 0 (
    echo [ERROR] dotnet restore failed. Make sure .NET 8 SDK is installed.
    pause
    exit /b 1
)
echo       Done.
echo.

echo [4/5] Running database migration...
dotnet ef migrations add InitialCreate --project GuardianAI.Data --startup-project GuardianAI.Api 2>nul
dotnet ef database update --project GuardianAI.Data --startup-project GuardianAI.Api 2>nul
echo       Done.
echo.

echo [5/5] Starting API server (background)...
start "GuardianAI API" cmd /c "dotnet run --project GuardianAI.Api --urls http://localhost:5000"
echo       API starting at http://localhost:5000
echo       Swagger at http://localhost:5000/swagger
echo.

cd ..

echo ================================================
echo   Starting Web Frontend...
echo ================================================
cd web
call npm install
call npm run dev
cd ..
