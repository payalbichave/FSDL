#!/bin/sh
# Start backend
cd /app/backend && node server.js &

# Start frontend
cd /app/frontend && npx next start &

# Wait for any process to exit
wait -n
exit $?
