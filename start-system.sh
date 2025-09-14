#!/bin/bash

echo "Starting Ultimate AI Agents System..."

echo ""
echo "Starting API Server on port 3000..."
cd apps/api && pnpm dev &
API_PID=$!

echo ""
echo "Waiting 5 seconds for API server to start..."
sleep 5

echo ""
echo "Starting Dashboard on port 3005..."
cd ../dashboard && pnpm start &
DASHBOARD_PID=$!

echo ""
echo "System started successfully!"
echo ""
echo "API Server: http://localhost:3000"
echo "Dashboard: http://localhost:3005"
echo ""
echo "Press Ctrl+C to stop all services..."

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "Stopping services..."
    kill $API_PID 2>/dev/null
    kill $DASHBOARD_PID 2>/dev/null
    exit 0
}

# Trap Ctrl+C
trap cleanup SIGINT

# Wait for user to stop
wait
