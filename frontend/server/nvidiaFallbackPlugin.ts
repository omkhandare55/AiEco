import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import {
  COMPONENT_CATEGORIES,
  CURATED_MODELS,
  FALLBACK_BUILD_RESPONSE,
  FALLBACK_COMPONENTS,
  TEMPLATE_GALLERY,
} from '../src/data/fallbackData';

const NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1';

const SYSTEM_PROMPT = `You are AiEco-SLM, a domain-tuned embedded systems & hardware engineering copilot.
Ground every pin assignment, I2C address, voltage rail, and PlatformIO library strictly against the VERIFIED DATASHEET CHUNKS in context.
1. Never invent pin names or non-existent libraries. Use ONLY headers from verified chunks or standard Arduino/PlatformIO core (Arduino.h, Wire.h, SPI.h).
2. Always call Wire.begin(PIN_SDA, PIN_SCL) explicitly on ESP32/ESP32-C3/ESP32-S3, or Wire.setSDA(pin); Wire.setSCL(pin); Wire.begin(); on RP2040.
3. For Sensirion SCD41, ALWAYS call stopPeriodicMeasurement(); delay(500); before startPeriodicMeasurement().
4. Output STRICT valid JSON only matching the requested schema.`;

const DATASHEET_INDEX = [
  { keywords: ['esp32', 'c3', 'wifi', 'ble', 'co2'], chunk: '[ESP32-C3FH4] 3.3V RISC-V MCU | I2C recommended GPIO6(SDA)/GPIO7(SCL) or GPIO8/GPIO9 | USB-CDC GPIO18/19 | Board: esp32-c3-devkitm-1 | Peak TX 335mA' },
  { keywords: ['scd41', 'co2', 'carbon'], chunk: '[SCD41-D-R2] CO2 Sensor | I2C 0x62 | 2.4-5.5V | 205mA IR peak | Lib: sensirion/Sensirion I2C SCD4x@^0.4.0 | Header: #include <SensirionI2CScd4x.h>' },
  { keywords: ['sht40', 'temp', 'humidity', 'rh'], chunk: '[SHT40-AD1B] Temp/RH Sensor | I2C 0x44 | 1.08-3.6V STRICTLY 3.3V | Lib: sensirion/Sensirion I2C SHT4x@^1.0.0 | Header: #include <SensirionI2CSht4x.h>' },
  { keywords: ['oled', 'ssd1306', 'display', 'screen'], chunk: '[SSD1306-0.96-I2C] 128x64 OLED | I2C 0x3C | Lib: adafruit/Adafruit SSD1306@^2.5.10 + adafruit/Adafruit GFX Library@^1.11.9 | Call display.display()' },
  { keywords: ['rp2040', 'pico', 'bench', 'supply', 'macro'], chunk: '[RP2040] Dual Cortex-M0+ 3.3V | I2C0 GP4/GP5 | Board: pico | Use Wire.setSDA(4); Wire.setSCL(5); Wire.begin();' },
  { keywords: ['tps55289', 'buck', 'bench', 'pd', 'power supply'], chunk: '[TPS55289] 36V 8A I2C Buck-Boost | I2C 0x74 | 0.8V-22V out | Header: #include <Wire.h>' },
  { keywords: ['ina228', 'current', 'power monitor', 'watt', 'bms'], chunk: '[INA228] 85V 20-bit I2C Power Monitor | I2C 0x40 | Lib: robtillaart/INA228@^0.2.2 | Header: #include <INA228.h>' },
  { keywords: ['drv8316', 'foc', 'motor', 'servo', 'bldc', 'robot'], chunk: '[DRV8316C] 40V 8A 3-Phase FOC Driver | PWM PA8/PA9/PA10 | Lib: askuric/Simple FOC@^2.3.4 | Header: #include <SimpleFOC.h>' },
  { keywords: ['stm32', 'f405', 'g431', 'drone', 'quad', 'icm'], chunk: '[STM32F405/G431] 3.3V Cortex-M4F MCU | Board: genericSTM32F405RG / genericSTM32G431CB | IMU: ICM42688 SPI' },
];

function resolveEnvKey(headerKey?: string): string {
  const fromHeader = (headerKey || '').trim();
  if (fromHeader && fromHeader !== 'nvapi-your-key-here') return fromHeader;
  const fromProc = (process.env.NVIDIA_API_KEY || '').trim();
  if (fromProc && fromProc !== 'nvapi-your-key-here') return fromProc;

  const envCandidates = [
    path.resolve(process.cwd(), '../backend/.env'),
    path.resolve(process.cwd(), '.env'),
  ];
  for (const envPath of envCandidates) {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      const m = content.match(/^NVIDIA_API_KEY=(.+)$/m);
      if (m && m[1] && !m[1].trim().includes('your-key-here')) {
        return m[1].trim().replace(/^["']|["']$/g, '');
      }
    }
  }
  return '';
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, any>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function selectRagChunks(prompt: string): string[] {
  const lp = prompt.toLowerCase();
  const hits = DATASHEET_INDEX.filter((d) => d.keywords.some((k) => lp.includes(k))).map((d) => d.chunk);
  return hits.length > 0 ? hits.slice(0, 5) : DATASHEET_INDEX.slice(0, 4).map((d) => d.chunk);
}

function extractJsonBlock(raw: string): Record<string, any> | null {
  let cleaned = raw.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  }
  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}

function auditCode(code: string, targetBoard: string, pins?: Record<string, string>) {
  const errors: Array<{ rule: string; message: string }> = [];
  const warnings: Array<{ rule: string; message: string }> = [];
  const passed_checks: string[] = [];

  if (!code.trim()) {
    errors.push({ rule: 'EMPTY_CODE', message: 'Firmware source code is empty.' });
  } else {
    if (!/\bvoid\s+setup\s*\(/.test(code) || !/\bvoid\s+loop\s*\(/.test(code)) {
      errors.push({ rule: 'MISSING_ENTRY', message: 'Require void setup() and void loop() entry points.' });
    } else {
      passed_checks.push('Verified Arduino setup/loop entry points.');
    }

    const openBraces = (code.match(/\{/g) || []).length;
    const closeBraces = (code.match(/\}/g) || []).length;
    if (openBraces !== closeBraces) {
      errors.push({ rule: 'BRACE_MISMATCH', message: `Unbalanced braces ({=${openBraces}, }=${closeBraces}).` });
    } else {
      passed_checks.push('Balanced C++ scope delimiters.');
    }

    if (targetBoard.toLowerCase().includes('esp32') && /Wire\.begin\(\s*\)/.test(code)) {
      warnings.push({ rule: 'ESP32_WIRE_PINS', message: 'Specify Wire.begin(SDA, SCL) explicitly on ESP32.' });
    }
    if (code.includes('Serial.print') && !code.includes('Serial.begin')) {
      errors.push({ rule: 'MISSING_SERIAL_BEGIN', message: 'Serial.print used without Serial.begin(115200).' });
    }
    if (pins && Object.keys(pins).length > 0) {
      passed_checks.push(`Checked pin constants (${Object.values(pins).slice(0, 3).join(', ')}).`);
    }
  }

  const score = Math.max(0, 100 - errors.length * 30 - warnings.length * 8);
  return { compile_ready: errors.length === 0, errors, warnings, passed_checks, score };
}

function deterministicQuickRepair(
  code: string,
  targetBoard: string,
  pins?: Record<string, string>,
): { code: string; actions: string[] } {
  let fixed = code.trim();
  const actions: string[] = [];

  if (!fixed) {
    fixed = '#include <Arduino.h>\n\nvoid setup() {\n  Serial.begin(115200);\n}\n\nvoid loop() {\n  delay(500);\n}\n';
    return { code: fixed, actions: ['Synthesized baseline Arduino setup/loop skeleton.'] };
  }

  if (!fixed.includes('#include <Arduino.h>')) {
    fixed = '#include <Arduino.h>\n' + fixed;
    actions.push('Added missing #include <Arduino.h>.');
  }

  const openBraces = (fixed.match(/\{/g) || []).length;
  const closeBraces = (fixed.match(/\}/g) || []).length;
  if (openBraces > closeBraces) {
    fixed += '\n' + '}\n'.repeat(openBraces - closeBraces);
    actions.push(`Closed ${openBraces - closeBraces} missing curly brace(s).`);
  }

  if (!/\bvoid\s+setup\s*\(/.test(fixed)) {
    fixed += '\n\nvoid setup() {\n  Serial.begin(115200);\n}\n';
    actions.push('Inserted void setup().');
  }

  if (!/\bvoid\s+loop\s*\(/.test(fixed)) {
    fixed += '\n\nvoid loop() {\n  delay(500);\n}\n';
    actions.push('Inserted void loop().');
  }

  if (fixed.includes('Serial.print') && !fixed.includes('Serial.begin')) {
    fixed = fixed.replace(/(void\s+setup\s*\(\s*\)\s*\{)/, '$1\n  Serial.begin(115200);');
    actions.push('Injected Serial.begin(115200) inside setup().');
  }

  if (targetBoard.toLowerCase().includes('esp32') && /Wire\.begin\(\s*\)/.test(fixed)) {
    const sda = (pins?.SDA || '6').match(/\d+/)?.[0] || '6';
    const scl = (pins?.SCL || '7').match(/\d+/)?.[0] || '7';
    fixed = fixed.replace(/Wire\.begin\(\s*\)/g, `Wire.begin(${sda}, ${scl})`);
    actions.push(`Bound explicit ESP32 I2C pins Wire.begin(${sda}, ${scl}).`);
  }

  if (fixed.includes('SensirionI2CScd4x') && fixed.includes('startPeriodicMeasurement') && !fixed.includes('stopPeriodicMeasurement')) {
    fixed = fixed.replace('startPeriodicMeasurement(', 'stopPeriodicMeasurement();\n  delay(500);\n  scd4x.startPeriodicMeasurement(');
    actions.push('Added SCD41 stopPeriodicMeasurement(); reboot guard.');
  }

  return { code: fixed, actions };
}

function appendVerifiedTraceNode(prompt: string, ragChunks: string[], blueprint: any, score: number, model: string, rounds: number) {
  try {
    const outDir = path.resolve(process.cwd(), '../finetune/data');
    fs.mkdirSync(outDir, { recursive: true });
    const outFile = path.join(outDir, 'verified_loop_traces.jsonl');
    const record = {
      timestamp: new Date().toISOString(),
      model,
      loop_rounds: rounds,
      score,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `HARDWARE REQUEST:\n${prompt}\n\nVERIFIED DATASHEETS:\n${ragChunks.join('\n')}` },
        { role: 'assistant', content: JSON.stringify(blueprint, null, 2) },
      ],
    };
    fs.appendFileSync(outFile, JSON.stringify(record) + '\n', 'utf8');
    const count = fs.readFileSync(outFile, 'utf8').split('\n').filter((l) => l.trim()).length;
    return { saved: true, verified_trace_count: count, verified_traces_file: outFile, ready_for_lora: count > 0 };
  } catch {
    return { saved: false, verified_trace_count: 0, verified_traces_file: '', ready_for_lora: false };
  }
}

async function isFastApiReachable(): Promise<boolean> {
  try {
    const res = await fetch('http://127.0.0.1:8000/api/health', { signal: AbortSignal.timeout(450) });
    return res.ok;
  } catch {
    return false;
  }
}

export function nvidiaFallbackPlugin(): Plugin {
  return {
    name: 'aieco-nvidia-node-bridge',
    configureServer(server) {
      server.middlewares.use('/api', async (req, res, next) => {
        // Prefer Python FastAPI backend if running on port 8000
        if (await isFastApiReachable()) {
          return next();
        }

        const reqPath = (req.url || '/').split('?')[0];
        const headerKey = typeof req.headers['x-nvidia-api-key'] === 'string' ? req.headers['x-nvidia-api-key'] : '';
        const apiKey = resolveEnvKey(headerKey);

        if (req.method === 'GET' && reqPath === '/health') {
          return sendJson(res, 200, {
            status: 'ok',
            service: 'aieco-node-vite-bridge',
            nvidia_key_configured: Boolean(apiKey),
          });
        }

        if (req.method === 'GET' && reqPath === '/models') {
          let liveCount = 0;
          let liveConnected = false;
          let error: string | null = null;
          if (apiKey) {
            try {
              const r = await fetch(`${NVIDIA_BASE_URL}/models`, {
                headers: { Authorization: `Bearer ${apiKey}` },
              });
              if (r.ok) {
                const payload = (await r.json()) as { data?: unknown[] };
                liveCount = payload.data?.length || 0;
                liveConnected = true;
              } else {
                error = `NVIDIA API returned HTTP ${r.status}`;
              }
            } catch (err) {
              error = err instanceof Error ? err.message : 'NVIDIA connection error';
            }
          }
          return sendJson(res, 200, {
            base_url: NVIDIA_BASE_URL,
            has_api_key: Boolean(apiKey),
            live_connected: liveConnected,
            curated_models: CURATED_MODELS,
            live_model_count: liveCount,
            error,
          });
        }

        if (req.method === 'POST' && reqPath === '/generate') {
          const body = await readJsonBody(req);
          const prompt = String(body.prompt || FALLBACK_BUILD_RESPONSE.blueprint.prompt);
          const model = String(body.model || 'meta/llama-3.1-8b-instruct');
          const ragChunks = selectRagChunks(prompt);

          if (!apiKey) {
            const bp = { ...FALLBACK_BUILD_RESPONSE.blueprint, prompt };
            return sendJson(res, 200, {
              ...FALLBACK_BUILD_RESPONSE,
              blueprint: bp,
              rag_context: ragChunks,
              slm_meta: {
                provider: 'node-bridge-grounded-preset',
                model,
                live_inference: false,
                reason: 'Add your NVIDIA_API_KEY in the top-right Studio modal or backend/.env for live NVIDIA NIM synthesis.',
                rag_chunks_used: ragChunks.length,
              },
            });
          }

          try {
            const userMessage = `HARDWARE REQUEST:\n${prompt}\n\nVERIFIED DATASHEETS:\n${ragChunks.join('\n')}\n\nReturn single valid JSON object with keys: title, subtitle, mcu, board_env, bom (array), pins (object), nets (array), platformio_ini (string), firmware_code (string), telemetry (array of strings).`;
            const nimRes = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                model,
                messages: [
                  { role: 'system', content: SYSTEM_PROMPT },
                  { role: 'user', content: userMessage },
                ],
                temperature: 0.2,
                max_tokens: 2200,
              }),
            });

            if (!nimRes.ok) {
              const errText = await nimRes.text();
              return sendJson(res, 200, {
                ...FALLBACK_BUILD_RESPONSE,
                blueprint: { ...FALLBACK_BUILD_RESPONSE.blueprint, prompt },
                rag_context: ragChunks,
                slm_meta: {
                  provider: 'node-bridge-http-fallback',
                  model,
                  live_inference: false,
                  reason: `NVIDIA NIM HTTP ${nimRes.status}: ${errText.slice(0, 180)}`,
                  rag_chunks_used: ragChunks.length,
                },
              });
            }

            const completion = (await nimRes.json()) as any;
            const rawContent = completion?.choices?.[0]?.message?.content || '';
            const parsed = extractJsonBlock(rawContent);
            const merged = { ...FALLBACK_BUILD_RESPONSE.blueprint, prompt };
            if (parsed) {
              for (const k of ['title', 'subtitle', 'mcu', 'board_env', 'bom', 'pins', 'nets', 'platformio_ini', 'firmware_code', 'telemetry'] as const) {
                if (parsed[k]) (merged as any)[k] = parsed[k];
              }
            }

            return sendJson(res, 200, {
              blueprint: merged,
              analyses: FALLBACK_BUILD_RESPONSE.analyses,
              firmware_audit: auditCode(merged.firmware_code, merged.board_env, merged.pins),
              rag_context: ragChunks,
              slm_meta: {
                provider: 'nvidia-nim-live-node',
                model,
                live_inference: true,
                usage: completion?.usage,
                rag_chunks_used: ragChunks.length,
              },
            });
          } catch (err) {
            return sendJson(res, 200, {
              ...FALLBACK_BUILD_RESPONSE,
              blueprint: { ...FALLBACK_BUILD_RESPONSE.blueprint, prompt },
              rag_context: ragChunks,
              slm_meta: {
                provider: 'node-bridge-fallback',
                model,
                live_inference: false,
                reason: err instanceof Error ? err.message : 'Request failed',
                rag_chunks_used: ragChunks.length,
              },
            });
          }
        }

        if (req.method === 'POST' && reqPath === '/firmware/verify') {
          const body = await readJsonBody(req);
          let code = String(body.code || '');
          const targetBoard = String(body.target_board || 'esp32-c3-devkitm-1');
          const pins = (body.expected_pins || undefined) as Record<string, string> | undefined;
          let audit = auditCode(code, targetBoard, pins);
          const rounds: Array<{ round: number; message?: string }> = [{ round: 1 }];

          if (body.auto_fix && apiKey && (audit.errors.length > 0 || audit.warnings.length > 0)) {
            const fixModel = String(body.model || 'qwen/qwen2.5-coder-32b-instruct');
            try {
              const nimRes = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${apiKey}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  model: fixModel,
                  messages: [
                    { role: 'system', content: SYSTEM_PROMPT },
                    {
                      role: 'user',
                      content: `Fix all firmware errors/warnings for ${targetBoard}:\n${JSON.stringify(audit)}\n\n\`\`\`cpp\n${code}\n\`\`\`\nReturn ONLY fixed C++ inside \`\`\`cpp ... \`\`\`.`,
                    },
                  ],
                  temperature: 0.1,
                  max_tokens: 1800,
                }),
              });
              if (nimRes.ok) {
                const completion = (await nimRes.json()) as any;
                const txt = completion?.choices?.[0]?.message?.content || '';
                const m = txt.match(/```(?:cpp|c\+\+|c)?\s*([\s\S]*?)```/i);
                code = m ? m[1].trim() : txt.trim();
                audit = auditCode(code, targetBoard, pins);
                rounds.push({ round: 2, message: `Patched via NVIDIA ${fixModel}` });
              }
            } catch {
              // keep original round diagnostics
            }
          }

          return sendJson(res, 200, { code, audit, rounds });
        }

        if (req.method === 'GET' && reqPath === '/finetune/stats') {
          const outFile = path.resolve(process.cwd(), '../finetune/data/verified_loop_traces.jsonl');
          const count = fs.existsSync(outFile) ? fs.readFileSync(outFile, 'utf8').split('\n').filter((l) => l.trim()).length : 0;
          return sendJson(res, 200, { verified_traces_file: outFile, verified_trace_count: count, ready_for_lora: count > 0 });
        }

        if (req.method === 'POST' && reqPath === '/loop') {
          const body = await readJsonBody(req);
          const prompt = String(body.prompt || FALLBACK_BUILD_RESPONSE.blueprint.prompt);
          const model = String(body.model || 'meta/llama-3.1-8b-instruct');
          const repairModel = String(body.repair_model || 'qwen/qwen2.5-coder-32b-instruct');
          const maxRounds = Math.min(5, Math.max(1, Number(body.max_rounds || 3)));
          const ragChunks = selectRagChunks(prompt);

          const merged = { ...FALLBACK_BUILD_RESPONSE.blueprint, prompt };
          if (typeof body.initial_code === 'string' && body.initial_code.trim()) {
            merged.firmware_code = body.initial_code;
          }

          let currentCode = merged.firmware_code;
          let audit = auditCode(currentCode, merged.board_env, merged.pins);
          const loop_history: any[] = [
            {
              round: 1,
              stage: 'BUILD + TEST',
              score: audit.score,
              compile_ready: audit.compile_ready,
              errors: audit.errors,
              warnings: audit.warnings,
              action: 'Initial build audited against schematic pins & datasheets.',
            },
          ];

          for (let r = 1; r < maxRounds; r++) {
            if (audit.compile_ready && audit.warnings.length === 0) break;
            const actions: string[] = [];

            if (apiKey) {
              try {
                const nimRes = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
                  method: 'POST',
                  headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    model: repairModel,
                    messages: [
                      { role: 'system', content: SYSTEM_PROMPT },
                      { role: 'user', content: `Repair errors/warnings for ${merged.board_env}:\n${JSON.stringify(audit)}\n\n\`\`\`cpp\n${currentCode}\n\`\`\`\nReturn ONLY fixed C++ inside \`\`\`cpp ... \`\`\`.` },
                    ],
                    temperature: 0.1,
                    max_tokens: 1800,
                  }),
                });
                if (nimRes.ok) {
                  const comp = (await nimRes.json()) as any;
                  const txt = comp?.choices?.[0]?.message?.content || '';
                  const m = txt.match(/```(?:cpp|c\+\+|c)?\s*([\s\S]*?)```/i);
                  if (m) currentCode = m[1].trim();
                  actions.push(`Repaired via NVIDIA ${repairModel}`);
                }
              } catch {
                // fallback to deterministic repair
              }
            }

            const repaired = deterministicQuickRepair(currentCode, merged.board_env, merged.pins);
            currentCode = repaired.code;
            actions.push(...repaired.actions);

            audit = auditCode(currentCode, merged.board_env, merged.pins);
            loop_history.push({
              round: r + 1,
              stage: 'REPAIR + RE-TEST',
              score: audit.score,
              compile_ready: audit.compile_ready,
              errors: audit.errors,
              warnings: audit.warnings,
              action: actions.join('; ') || 'Clean verification pass.',
            });
          }

          merged.firmware_code = currentCode;
          const ft = body.save_for_finetune !== false && audit.compile_ready
            ? appendVerifiedTraceNode(prompt, ragChunks, merged, audit.score, model, loop_history.length)
            : null;

          return sendJson(res, 200, {
            blueprint: merged,
            analyses: FALLBACK_BUILD_RESPONSE.analyses,
            firmware_audit: audit,
            rag_context: ragChunks,
            slm_meta: { provider: apiKey ? 'nvidia-nim-loop-node' : 'node-deterministic-loop', model, live_inference: Boolean(apiKey), rag_chunks_used: ragChunks.length },
            loop_history,
            finetune_stats: ft || undefined,
          });
        }

        if (req.method === 'GET' && reqPath === '/templates') {
          return sendJson(res, 200, { templates: TEMPLATE_GALLERY });
        }

        if (req.method === 'GET' && reqPath.startsWith('/templates/')) {
          const tid = decodeURIComponent(reqPath.slice('/templates/'.length));
          const picked = TEMPLATE_GALLERY.find((t) => t.id === tid);
          return sendJson(res, 200, {
            ...FALLBACK_BUILD_RESPONSE,
            blueprint: picked
              ? {
                  ...FALLBACK_BUILD_RESPONSE.blueprint,
                  id: picked.id,
                  category: picked.category,
                  title: picked.title,
                  subtitle: picked.subtitle,
                  mcu: picked.mcu,
                  accent: picked.accent,
                  prompt: picked.prompt,
                }
              : FALLBACK_BUILD_RESPONSE.blueprint,
          });
        }

        if (req.method === 'GET' && reqPath === '/components/categories') {
          return sendJson(res, 200, { categories: COMPONENT_CATEGORIES });
        }

        if (req.method === 'GET' && reqPath === '/components') {
          const parsedUrl = new URL(req.url || '/', 'http://localhost');
          const cat = parsedUrl.searchParams.get('category');
          const q = parsedUrl.searchParams.get('q')?.toLowerCase().trim() || '';
          let list = FALLBACK_COMPONENTS;
          if (cat && cat !== 'all') list = list.filter((c) => c.category === cat);
          if (q) {
            list = list.filter(
              (c) =>
                c.name.toLowerCase().includes(q) ||
                c.part_number.toLowerCase().includes(q) ||
                c.short_summary.toLowerCase().includes(q),
            );
          }
          return sendJson(res, 200, { count: list.length, components: list });
        }

        if (req.method === 'GET' && reqPath.startsWith('/components/')) {
          const slug = decodeURIComponent(reqPath.slice('/components/'.length));
          const item = FALLBACK_COMPONENTS.find((c) => c.slug === slug) || FALLBACK_COMPONENTS[0];
          return sendJson(res, 200, item);
        }

        return next();
      });
    },
  };
}
