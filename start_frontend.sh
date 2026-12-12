#!/bin/bash
echo "Starting SasyaVedha Frontend..."
cd "$(dirname "$0")/frontend"
if [ ! -d "node_modules" ]; then
  npm install
fi
BROWSER=none DANGEROUSLY_DISABLE_HOST_CHECK=true npm start
