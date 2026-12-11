@echo off
echo ===================================================
echo Starting Hostel Management System...
echo ===================================================

start "Backend Server (Port 5000)" cmd /k "cd backend && npm start"
start "Frontend Server (Port 5173)" cmd /k "cd frontend && npm run dev"

echo.
echo Both servers have been launched!
echo - Backend: http://localhost:5000
echo - Frontend: http://localhost:5173
echo.
