@echo off
cd /d "C:\Koding\Status dashboard"
git add -A
git commit -m "Initial commit - driftsstatus dashboard"
git branch -M main
echo Done!
git log --oneline -1
pause
