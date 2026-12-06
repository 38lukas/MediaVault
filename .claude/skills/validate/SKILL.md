---
name: validate
description: Runs MediaVault's checks (backend compile, backend tests, frontend lint, frontend build) and reports one line per check. Use before finishing any change and when the user wants checks or tests run.
argument-hint: "Optional: -Skip compile,test,lint,build  -FullOutput"
---

Run in the repository root:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\.claude\scripts\validate.ps1 $ARGUMENTS
```

- Backend checks use `backend\venv\Scripts\python.exe`.
- On failure it shows the last 40 lines; `-FullOutput` shows everything. Rerun single commands directly in their folder to retest.
- Report per check: passed / failed / not run. Failures not caused by the current change: report, don't fix.
