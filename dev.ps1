# Starts the backend in a new window and the frontend in this one.
$root = $PSScriptRoot

Start-Process powershell -WorkingDirectory "$root\backend" -ArgumentList `
    '-NoExit', '-Command', '.\venv\Scripts\python.exe -m uvicorn app.main:app --reload'

Set-Location "$root\frontend"
npm run dev
