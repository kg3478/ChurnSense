#!/bin/bash
# ChurnSense — One-command startup script
# Usage: ./start.sh

set -e
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$PROJECT_DIR/backend"
FRONTEND_DIR="$PROJECT_DIR/frontend"
VENV_DIR="$PROJECT_DIR/.venv"

echo ""
echo "╔══════════════════════════════════════╗"
echo "║     ChurnSense — Starting Up          ║"
echo "╚══════════════════════════════════════╝"
echo ""

# ── Backend Setup ───────────────────────────────────────────
echo "▸ Setting up Python virtual environment…"
if [ ! -d "$VENV_DIR" ]; then
  python3 -m venv "$VENV_DIR"
fi

source "$VENV_DIR/bin/activate"

echo "▸ Installing backend dependencies…"
pip install -q -r "$BACKEND_DIR/requirements.txt"

# ── Generate Data + Train Model ─────────────────────────────
if [ ! -f "$BACKEND_DIR/data/users.csv" ]; then
  echo "▸ Generating synthetic dataset…"
  cd "$BACKEND_DIR"
  python3 data/simulate_data.py
fi

if [ ! -f "$BACKEND_DIR/ml/artefacts/xgb_model.pkl" ]; then
  echo "▸ Training XGBoost model (this takes ~30 seconds)…"
  cd "$BACKEND_DIR/ml"
  python3 train.py
  echo "▸ Running predictions + SHAP…"
  cd "$BACKEND_DIR"
  python3 -c "
import sys; sys.path.insert(0,'.')
from ml.predict import run_predictions
run_predictions()
"
fi

# ── Start Backend ────────────────────────────────────────────
echo ""
echo "▸ Starting FastAPI backend on http://localhost:8000 …"
cd "$BACKEND_DIR"
uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!
echo "  Backend PID: $BACKEND_PID"

# ── Frontend Setup ───────────────────────────────────────────
echo ""
echo "▸ Installing frontend dependencies…"
cd "$FRONTEND_DIR"
npm install --silent

echo "▸ Starting Vite dev server on http://localhost:5173 …"
npm run dev &
FRONTEND_PID=$!
echo "  Frontend PID: $FRONTEND_PID"

# ── Done ─────────────────────────────────────────────────────
echo ""
echo "✅  ChurnSense is running!"
echo ""
echo "   🌐  Dashboard  →  http://localhost:5173"
echo "   📡  API Docs   →  http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop both servers."

# Wait & cleanup on exit
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo ''; echo 'Stopped.'" INT TERM
wait
