@echo off
echo Starting Ultimate AI Agents Dashboard...

REM Check if .env file exists
if not exist .env (
    echo Creating .env file from template...
    copy env.example .env
    echo Please edit .env file with your API and WebSocket URLs
)

REM Install dependencies if node_modules doesn't exist
if not exist node_modules (
    echo Installing dependencies...
    npm install
)

REM Start the development server
echo Starting development server on http://localhost:3001
npm start
