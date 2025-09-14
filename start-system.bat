@echo off
echo Starting Ultimate AI Agents System...

echo.
echo Starting API Server on port 3000...
start "API Server" cmd /k "cd apps/api && pnpm dev"

echo.
echo Waiting 5 seconds for API server to start...
timeout /t 5 /nobreak > nul

echo.
echo Starting Dashboard on port 3005...
start "Dashboard" cmd /k "cd apps/dashboard && pnpm start"

echo.
echo System started successfully!
echo.
echo API Server: http://localhost:3000
echo Dashboard: http://localhost:3005
echo.
echo Press any key to exit...
pause > nul
