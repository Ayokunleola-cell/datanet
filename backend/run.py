#!/usr/bin/env python
"""
DataNest Backend Runner
Run this from the backend/ directory: python run.py
Or from the datanest/ root: python backend/run.py
"""
import sys
import os

# Add the backend directory's parent to path so relative imports work
backend_dir = os.path.dirname(os.path.abspath(__file__))
datanest_dir = os.path.dirname(backend_dir)
parent_dir = os.path.dirname(datanest_dir)

# We want to import as 'datanest.backend.main' so add parent of datanest/ to path
sys.path.insert(0, parent_dir)

import uvicorn

if __name__ == "__main__":
    uvicorn.run(
        "datanest.backend.main:app",
        host="0.0.0.0",
        port=8000,
        reload=False,          # disable reload so all output stays in one process
        log_level="debug",
    )
