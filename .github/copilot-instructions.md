# MediaVault: Copilot instructions

Private media tracker. Backend: FastAPI, SQLAlchemy 2, Pydantic 2, Alembic, Postgres (Neon).
Frontend: Next.js 16 static export, React 19, TypeScript strict, MUI 9, Tailwind 4, RTK Query.

## Commands
- Backend (`backend/`): `uvicorn app.main:app --reload`, `pytest -q --no-header -x`,
  `python -m compileall -q app tests`
- Frontend (`frontend/`): `npm run dev --silent`, `npm run lint --silent`, `npm run build --silent`

## Rules
- Schema changes: new idempotent Alembic revision; never drop or rewrite data in the same change.
- Every backend route depends on `get_current_username` and filters queries by it.
- Frontend data access only via RTK Query endpoints; UI text via `useT()` (English + German).
- Backend logic changes get a small test under `backend/tests/` mirroring `app/`. No frontend tests.

## Output
- Be concise; no pleasantries or boilerplate.
- Show only changed code or diffs unless a full file is requested.
- Use quiet flags and trim long logs.
- Don't read lockfiles, `node_modules`, `venv`, `out/`, `.next/` or unrelated files unless asked.
