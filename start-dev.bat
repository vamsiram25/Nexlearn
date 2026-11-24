@echo off
echo =====================================================
echo   NexLearn LMS - Local Development Startup
echo =====================================================
echo.
echo [1] Starting server...
start "NexLearn Server" cmd /k "cd /d %~dp0server && npm run dev"
echo.
echo [2] Waiting 3 seconds...
timeout /t 3 /nobreak > nul
echo.
echo [3] Starting client...
start "NexLearn Client" cmd /k "cd /d %~dp0client && npm run dev"
echo.
echo =====================================================
echo   App running at:
echo   Frontend: http://localhost:5173
echo   Backend:  http://localhost:5000
echo   Health:   http://localhost:5000/api/health
echo =====================================================
echo.
echo Test accounts:
echo   Admin:      admin@nexlearn.com / admin123
echo   Instructor: john.instructor@nexlearn.com / instructor123
echo   Student:    alice@student.com / student123
echo.
pause
