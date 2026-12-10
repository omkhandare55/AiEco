# AiEco — Open-Source SLM Hardware & 3D Engineering Copilot

Hardware design workbench, 3D component simulator & embedded firmware copilot powered by NVIDIA NIM (`https://integrate.api.nvidia.com/v1`) open-source SLMs (`meta/llama-3.1-8b-instruct`, `qwen/qwen2.5-coder-32b-instruct`, `meta/llama-3.2-3b-instruct`, `microsoft/phi-4-mini-instruct`), grounded datasheet/pinout RAG, deterministic physics verification, autonomous Build → Test → Repair loops, and a custom LoRA/QLoRA fine-tuning pipeline.

## Quick Start

### 1. Backend (FastAPI + NVIDIA NIM + Datasheet RAG)
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
# Set NVIDIA_API_KEY=nvapi-... in backend/.env
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (React + Vite + Three.js / Canvas Workbench)
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. You can configure your `NVIDIA_API_KEY` either in `backend/.env` or directly in the browser Studio Key Drawer (stored in `sessionStorage` and sent securely via `X-NVIDIA-API-Key` header).

### 3. Fine-Tuning Your Own Embedded Firmware SLM (LoRA / QLoRA)
```bash
cd finetune
python generate_dataset.py
pip install -r requirements.txt
python train_lora.py --base_model Qwen/Qwen2.5-Coder-7B-Instruct --epochs 3
```
