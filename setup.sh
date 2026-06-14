#!/bin/bash
echo "==============================================="
echo "  GUARDIAN AI - Quick Setup Script (Linux/Mac)"
echo "==============================================="
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "[ERROR] Docker is not running. Please start Docker first."
    exit 1
fi

echo "[1/5] Starting PostgreSQL and Redis..."
docker run -d -p 5432:5432 -e POSTGRES_DB=guardian_ai -e POSTGRES_PASSWORD=postgres --name guardian-postgres postgres:16-alpine 2>/dev/null
docker run -d -p 6379:6379 --name guardian-redis redis:7-alpine 2>/dev/null
echo "      Done."

echo "[2/5] Waiting for PostgreSQL..."
sleep 5
echo "      Done."

echo "[3/5] Building backend..."
cd backend
dotnet restore GuardianAI.Api/GuardianAI.Api.csproj
echo "      Done."

echo "[4/5] Running migration..."
dotnet ef migrations add InitialCreate --project GuardianAI.Data --startup-project GuardianAI.Api 2>/dev/null
dotnet ef database update --project GuardianAI.Data --startup-project GuardianAI.Api 2>/dev/null
echo "      Done."

echo "[5/5] Starting API server..."
dotnet run --project GuardianAI.Api --urls http://localhost:5000 &
API_PID=$!
echo "      API PID: $API_PID"
echo ""

cd ..

echo "==============================================="
echo "  Starting Web Frontend..."
echo "==============================================="
cd web
npm install
npm run dev &
cd ..

echo ""
echo "==============================================="
echo "  GUARDIAN AI is running!"
echo "==============================================="
echo "  API:        http://localhost:5000"
echo "  Swagger:    http://localhost:5000/swagger"
echo "  Web App:    http://localhost:5173"
echo ""
echo "  Demo Login: demo@guardianai.com / Demo123!"
echo ""
echo "  To simulate driving: POST http://localhost:5000/api/simulator/start"
echo "  To stop simulator:   POST http://localhost:5000/api/simulator/stop"
echo ""
