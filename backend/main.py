"""
main.py
ChurnSense FastAPI application entry point.
"""

import os
import sys

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Make backend root importable when running from project root
sys.path.insert(0, os.path.dirname(__file__))

from api.routes import router

app = FastAPI(
    title="ChurnSense API",
    description="EdTech User Dropout Prediction & Intervention Engine",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api")


@app.get("/")
def root():
    return {
        "service": "ChurnSense API",
        "version": "1.0.0",
        "docs": "/docs",
        "status": "running",
    }


@app.get("/health")
def health():
    return {"status": "ok"}
