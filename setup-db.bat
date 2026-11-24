@echo off
echo =====================================================
echo   NexLearn - Database Setup
echo =====================================================
echo.
echo Make sure PostgreSQL is running and .env DATABASE_URL is set!
echo.
cd /d %~dp0server
echo [1] Generating Prisma client...
npx prisma generate
echo.
echo [2] Running migrations...
npx prisma migrate dev --name init
echo.
echo [3] Seeding database...
npx tsx prisma/seed.ts
echo.
echo Done! Database is ready.
pause
