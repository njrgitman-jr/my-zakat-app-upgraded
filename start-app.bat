@echo off
title My Zakat App

echo ===============================
echo STARTING MY ZAKAT APP
echo ===============================

echo Starting SQL Server...
net start MSSQL$SQLEXPRESS01

echo Starting Backend...
cd /d C:\Apps\my-zakat-app\server
start cmd /k "npm start"

timeout /t 3 >nul

echo Opening Browser...
start http://localhost:5000

echo ===============================
echo APP STARTED
echo ===============================
pause
