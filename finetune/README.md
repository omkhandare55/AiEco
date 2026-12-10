# AiEco SLM LoRA / QLoRA Fine-Tuning Pipeline

This directory generates domain-aligned supervised fine-tuning traces directly from AiEco's curated component datasheets (`backend/app/rag_store.py`) and verified hardware blueprints (`backend/app/presets.py`), then fine-tunes open-weight SLMs (`Qwen/Qwen2.5-Coder-7B-Instruct` or `meta-llama/Llama-3.1-8B-Instruct`).

## Steps
1. Generate dataset (`embedded_slm_train.jsonl` + `embedded_slm_eval.jsonl`):
```bash
python generate_dataset.py
```

2. Train 4-bit QLoRA adapter (fits on single 16 GB–24 GB VRAM GPU such as RTX 4080/4090 or L4):
```bash
pip install -r requirements.txt
python train_lora.py --base_model Qwen/Qwen2.5-Coder-7B-Instruct --epochs 3
```

3. Deploy merged weights or LoRA adapter with vLLM / NVIDIA NIM LoRA serving, or use the exact few-shot + RAG alignment baked into `backend/app/nvidia_client.py` with your `NVIDIA_API_KEY`.
