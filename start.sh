#!/bin/bash
# Word Chain Battle — Production Start
# This starts the game server that serves both the API and the game UI
# Access at: http://localhost:3001

cd "$(dirname "$0")/server"
echo "Starting Word Chain Battle..."
npx tsx src/index.ts
