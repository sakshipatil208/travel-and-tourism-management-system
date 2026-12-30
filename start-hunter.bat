@echo off
title Hunter - Hunt Your Next Horizon
echo Starting unified Hunter server on http://localhost:8080 ...
start "" "http://localhost:8080"
cd /d "%~dp0backend"
"C:\Users\Sakshi\.jdks\openjdk-27.0.1.1\bin\java.exe" -jar target\smart-travel-backend-1.0.0.jar
