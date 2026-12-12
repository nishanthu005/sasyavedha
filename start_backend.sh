#!/bin/bash
echo "Starting SasyaVedha Backend..."
cd "$(dirname "$0")/backend"
if [ -x ".venv/bin/python" ]; then
  .venv/bin/python app.py
else
  pip install -r requirements.txt -q
  python app.py
fi
