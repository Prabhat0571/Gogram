#!/bin/bash

echo "Starting backend server..."
go run . &

echo "Waiting for backend to start..."
sleep 3

echo "Starting frontend development server..."
cd client && npm run dev
