#!/bin/bash

# Start the Ultimate AI Agents Dashboard
echo "Starting Ultimate AI Agents Dashboard..."

# Check if .env file exists
if [ ! -f .env ]; then
    echo "Creating .env file from template..."
    cp env.example .env
    echo "Please edit .env file with your API and WebSocket URLs"
fi

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
fi

# Start the development server
echo "Starting development server on http://localhost:3001"
npm start
