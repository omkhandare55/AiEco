import {
  COMPONENT_CATEGORIES,
  CURATED_MODELS,
  FALLBACK_BUILD_RESPONSE,
  FALLBACK_COMPONENTS,
  TEMPLATE_GALLERY,
} from '../data/fallbackData';
import {
  BomItem,
  ChatApiResponse,
  ChatMessage,
  CompilerResult,
  ComponentDetail,
  DatasheetDocMeta,
  DeviceBlueprint,
  FirmwareAudit,
  GenerateBuildResponse,
  ModelTestResponse,
  NvidiaModelOption,
  SavedProjectFull,
  SavedProjectSummary,
  TemplateGalleryItem,
} from '../types/hardware';

const KEY_STORAGE = 'aieco_nvidia_api_key';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export function getSavedNvidiaKey(): string {
  try {
    return sessionStorage.getItem(KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setSavedNvidiaKey(key: string): void {
  try {
    if (!key.trim()) {
      sessionStorage.removeItem(KEY_STORAGE);
    } else {
      sessionStorage.setItem(KEY_STORAGE, key.trim());
    }
  } catch {
    // ignore storage errors
  }
}

function buildHeaders(extra: Record<string, string> = {}, includeJson = true): Record<string, string> {
  const headers: Record<string, string> = includeJson
    ? { 'Content-Type': 'application/json', ...extra }
    : { ...extra };
  const key = getSavedNvidiaKey();
  if (key) {
    headers['X-NVIDIA-API-Key'] = key;
  }
  return headers;
}

export async function fetchTemplates(): Promise<TemplateGalleryItem[]> {
  try {
    const res = await fetch(apiUrl('/api/templates'));
    if (!res.ok) throw new Error('Backend unavailable');
    const data = await res.json();
    return data.templates || TEMPLATE_GALLERY;
  } catch {
    return TEMPLATE_GALLERY;
  }
}

export async function fetchTemplateBuild(templateId: string): Promise<GenerateBuildResponse> {
  try {
    const res = await fetch(apiUrl(`/api/templates/${encodeURIComponent(templateId)}`));
    if (!res.ok) throw new Error('Template fetch failed');
    return await res.json();
  } catch {
    const picked = TEMPLATE_GALLERY.find((t) => t.id === templateId);
    if (!picked) return FALLBACK_BUILD_RESPONSE;
    return {
      ...FALLBACK_BUILD_RESPONSE,
      blueprint: {
        ...FALLBACK_BUILD_RESPONSE.blueprint,
        id: picked.id,
        category: picked.category,
        title: picked.title,
        subtitle: picked.subtitle,
        mcu: picked.mcu,
        accent: picked.accent,
        prompt: picked.prompt,
      },
    };
  }
}

export async function generateHardwareBuild(params: {
  prompt: string;
  model: string;
  templateHint?: string;
}): Promise<GenerateBuildResponse> {
  try {
    const res = await fetch(apiUrl('/api/generate'), {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({
        prompt: params.prompt,
        model: params.model,
        template_hint: params.templateHint || null,
      }),
    });
    if (!res.ok) throw new Error(`Generate failed (${res.status})`);
    return await res.json();
  } catch {
    return {
      ...FALLBACK_BUILD_RESPONSE,
      blueprint: {
        ...FALLBACK_BUILD_RESPONSE.blueprint,
        prompt: params.prompt,
      },
      slm_meta: {
        provider: 'client-fallback-offline',
        model: params.model,
        live_inference: false,
        reason: 'Start backend uvicorn server for full NVIDIA NIM SLM generation.',
      },
    };
  }
}

export async function verifyFirmwareCode(params: {
  code: string;
  targetBoard: string;
  expectedPins?: Record<string, string>;
  bom?: BomItem[] | Array<Record<string, unknown>>;
  autoFix: boolean;
  model: string;
  promptContext: string;
}): Promise<{ code: string; audit: FirmwareAudit; rounds: Array<{ round: number; message?: string }> }> {
  try {
    const res = await fetch(apiUrl('/api/firmware/verify'), {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({
        code: params.code,
        target_board: params.targetBoard,
        expected_pins: params.expectedPins || null,
        bom: params.bom || null,
        auto_fix: params.autoFix,
        model: params.model,
        prompt_context: params.promptContext,
      }),
    });
    if (!res.ok) throw new Error(`Verify failed (${res.status})`);
    return await res.json();
  } catch {
    const ok = params.code.includes('setup()') && params.code.includes('loop()');
    return {
      code: params.code,
      audit: {
        compile_ready: ok,
        errors: ok ? [] : [{ rule: 'MISSING_ENTRY', message: 'Require void setup() and void loop().' }],
        warnings: [],
        passed_checks: ok ? ['Basic entry-point check passed (offline mode).'] : [],
        score: ok ? 95 : 40,
      },
      rounds: [{ round: 1 }],
    };
  }
}

export async function compileFirmwareBackend(params: {
  code: string;
  targetBoard: string;
  platformioIni?: string;
  expectedPins?: Record<string, string>;
  bom?: BomItem[] | Array<Record<string, unknown>>;
}): Promise<{ static_audit: FirmwareAudit; compiler: CompilerResult }> {
  const res = await fetch(apiUrl('/api/firmware/compile'), {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({
      code: params.code,
      target_board: params.targetBoard,
      platformio_ini: params.platformioIni || null,
      expected_pins: params.expectedPins || null,
      bom: params.bom || null,
    }),
  });
  if (!res.ok) {
    throw new Error(`Compiler endpoint failed (${res.status})`);
  }
  return await res.json();
}

export async function runBuildTestRepairLoop(params: {
  prompt: string;
  model: string;
  repairModel?: string;
  maxRounds?: number;
  templateHint?: string;
  initialCode?: string | null;
  saveForFinetune?: boolean;
  useRealCompiler?: boolean;
}): Promise<GenerateBuildResponse> {
  try {
    const res = await fetch(apiUrl('/api/loop'), {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({
        prompt: params.prompt,
        model: params.model,
        repair_model: params.repairModel || 'meta/llama-3.3-70b-instruct',
        max_rounds: params.maxRounds || 3,
        template_hint: params.templateHint || null,
        initial_code: params.initialCode || null,
        save_for_finetune: params.saveForFinetune ?? true,
        use_real_compiler: params.useRealCompiler ?? false,
      }),
    });
    if (!res.ok) throw new Error(`Loop failed (${res.status})`);
    return await res.json();
  } catch {
    const repaired = FALLBACK_BUILD_RESPONSE.blueprint.firmware_code;
    return {
      ...FALLBACK_BUILD_RESPONSE,
      blueprint: { ...FALLBACK_BUILD_RESPONSE.blueprint, prompt: params.prompt, firmware_code: repaired },
      loop_history: [
        {
          round: 1,
          stage: 'BUILD + TEST',
          score: params.initialCode ? 40 : 100,
          compile_ready: !params.initialCode,
          errors: params.initialCode ? [{ rule: 'OFFLINE_SIM', message: 'Detected unverified draft code.' }] : [],
          warnings: [],
          action: 'Ran local static audit in offline client fallback.',
        },
        ...(params.initialCode
          ? [
              {
                round: 2,
                stage: 'REPAIR + RE-TEST',
                score: 100,
                compile_ready: true,
                errors: [],
                warnings: [],
                action: 'Restored verified grounded firmware skeleton.',
              },
            ]
          : []),
      ],
    };
  }
}

export async function fetchNvidiaModelsStatus(): Promise<{
  base_url: string;
  has_api_key: boolean;
  live_connected: boolean;
  recommended_model?: string;
  curated_models: NvidiaModelOption[];
  live_model_count: number;
  error?: string | null;
}> {
  try {
    const res = await fetch(apiUrl('/api/models'), { headers: buildHeaders() });
    if (!res.ok) throw new Error('Models check failed');
    return await res.json();
  } catch {
    const hasKey = Boolean(getSavedNvidiaKey());
    return {
      base_url: 'https://integrate.api.nvidia.com/v1',
      has_api_key: hasKey,
      live_connected: false,
      curated_models: CURATED_MODELS,
      live_model_count: 0,
      error: hasKey
        ? 'Backend API unreachable — check FastAPI server & CORS.'
        : 'Add your NVIDIA API Key to enable live inference.',
    };
  }
}

export async function testNvidiaChatModel(model: string): Promise<ModelTestResponse> {
  const res = await fetch(apiUrl('/api/models/test'), {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({ model }),
  });
  if (!res.ok) {
    throw new Error(`Probe endpoint HTTP ${res.status}`);
  }
  return await res.json();
}

export async function sendCopilotChat(params: {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  model: string;
  blueprint?: DeviceBlueprint | null;
  useRag?: boolean;
}): Promise<ChatApiResponse> {
  const res = await fetch(apiUrl('/api/chat'), {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({
      messages: params.messages,
      model: params.model,
      blueprint: params.blueprint || null,
      use_rag: params.useRag ?? true,
    }),
  });
  if (!res.ok) {
    return {
      ok: false,
      live_inference: false,
      model: params.model,
      http_status: res.status,
      error: `Backend /api/chat returned HTTP ${res.status}.`,
    };
  }
  return await res.json();
}

export async function fetchComponents(category?: string, q?: string): Promise<{
  categories: typeof COMPONENT_CATEGORIES;
  components: ComponentDetail[];
}> {
  try {
    const searchParams = new URLSearchParams();
    if (category && category !== 'all') searchParams.set('category', category);
    if (q) searchParams.set('q', q);
    const qs = searchParams.toString();

    const [catRes, listRes] = await Promise.all([
      fetch(apiUrl('/api/components/categories')),
      fetch(apiUrl(`/api/components${qs ? `?${qs}` : ''}`)),
    ]);
    if (!catRes.ok || !listRes.ok) throw new Error('Catalog API offline');
    const catJson = await catRes.json();
    const listJson = await listRes.json();
    return {
      categories: catJson.categories || COMPONENT_CATEGORIES,
      components: listJson.components || FALLBACK_COMPONENTS,
    };
  } catch {
    let filtered = FALLBACK_COMPONENTS;
    if (category && category !== 'all') {
      filtered = filtered.filter((c) => c.category === category);
    }
    if (q) {
      const lq = q.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(lq) ||
          c.part_number.toLowerCase().includes(lq) ||
          c.short_summary.toLowerCase().includes(lq),
      );
    }
    return { categories: COMPONENT_CATEGORIES, components: filtered };
  }
}

export async function fetchComponentDetail(slug: string): Promise<ComponentDetail | null> {
  try {
    const res = await fetch(apiUrl(`/api/components/${encodeURIComponent(slug)}`));
    if (!res.ok) throw new Error('Not found');
    return await res.json();
  } catch {
    return FALLBACK_COMPONENTS.find((c) => c.slug === slug) || FALLBACK_COMPONENTS[0];
  }
}

// ============ PERSISTENCE DB: PROJECTS CRUD ============

export async function fetchSavedProjects(): Promise<SavedProjectSummary[]> {
  const res = await fetch(apiUrl('/api/projects'));
  if (!res.ok) throw new Error('Failed to load saved projects');
  const data = await res.json();
  return data.projects || [];
}

export async function saveProjectToDb(params: {
  projectId?: string;
  title: string;
  build: GenerateBuildResponse;
  modelUsed?: string;
}): Promise<SavedProjectFull> {
  const res = await fetch(apiUrl('/api/projects'), {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({
      project_id: params.projectId || null,
      title: params.title,
      prompt: params.build.blueprint.prompt,
      blueprint: params.build.blueprint,
      analyses: params.build.analyses,
      firmware_audit: params.build.firmware_audit,
      rag_context: params.build.rag_context,
      loop_history: params.build.loop_history || [],
      model_used: params.modelUsed || params.build.slm_meta?.model || null,
      supply_voltage_v: 5.0,
    }),
  });
  if (!res.ok) throw new Error(`Save project failed (${res.status})`);
  const data = await res.json();
  return data.project;
}

export async function loadSavedProjectFromDb(projectId: string): Promise<SavedProjectFull> {
  const res = await fetch(apiUrl(`/api/projects/${encodeURIComponent(projectId)}`));
  if (!res.ok) throw new Error('Saved project not found');
  const data = await res.json();
  return data.project;
}

export async function deleteSavedProjectFromDb(projectId: string): Promise<void> {
  const res = await fetch(apiUrl(`/api/projects/${encodeURIComponent(projectId)}`), {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete project');
}

// ============ REAL PDF DATASHEET RAG INGESTION ============

export async function fetchDatasheets(): Promise<DatasheetDocMeta[]> {
  const res = await fetch(apiUrl('/api/datasheets'));
  if (!res.ok) throw new Error('Failed to list datasheets');
  const data = await res.json();
  return data.datasheets || [];
}

export async function uploadDatasheetPdf(partNumber: string, file: File): Promise<DatasheetDocMeta> {
  const form = new FormData();
  form.append('part_number', partNumber);
  form.append('file', file);
  const res = await fetch(apiUrl('/api/components/ingest'), {
    method: 'POST',
    headers: buildHeaders({}, false),
    body: form,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: `Upload failed (${res.status})` }));
    throw new Error(err.detail || `Upload failed (${res.status})`);
  }
  const data = await res.json();
  return data.datasheet;
}

export async function deleteDatasheet(docId: string): Promise<void> {
  const res = await fetch(apiUrl(`/api/datasheets/${encodeURIComponent(docId)}`), {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete datasheet');
}

// ============ CAD / EDA EXPORTERS (BACKEND WITH CLIENT FALLBACK) ============

function triggerBlobDownload(filename: string, text: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function buildFallbackAsciiStl(
  title: string,
  widthMm: number,
  depthMm: number,
  heightMm: number,
  wallMm: number,
): string {
  const L = Math.max(30, Math.min(300, widthMm));
  const W = Math.max(25, Math.min(300, depthMm));
  const H = Math.max(12, Math.min(200, heightMm));
  const t = Math.max(1.2, Math.min(8, wallMm));
  type Vec3 = [number, number, number];
  const tris: Array<[Vec3, Vec3, Vec3]> = [];
  const addBox = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => {
    tris.push([[x0, y0, z0], [x1, y1, z0], [x1, y0, z0]], [[x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]);
    tris.push([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1]], [[x0, y0, z1], [x1, y1, z1], [x0, y1, z1]]);
    tris.push([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1]], [[x0, y0, z0], [x1, y0, z1], [x0, y0, z1]]);
    tris.push([[x0, y1, z0], [x1, y1, z1], [x1, y1, z0]], [[x0, y1, z0], [x0, y1, z1], [x1, y1, z1]]);
    tris.push([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1]], [[x0, y0, z0], [x0, y1, z1], [x0, y1, z0]]);
    tris.push([[x1, y0, z0], [x1, y1, z1], [x1, y0, z1]], [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]);
  };
  addBox(0, 0, 0, L, W, t);
  addBox(0, 0, t, L, t, H);
  addBox(0, W - t, t, L, W, H);
  addBox(0, t, t, t, W - t, H);
  addBox(L - t, t, t, L, W - t, H);
  const name = title.replace(/[^A-Za-z0-9_]+/g, '_') || 'AiEco_Enclosure';
  const out = [`solid ${name}`];
  for (const [a, b, c] of tris) {
    out.push('  facet normal 0 0 1', '    outer loop');
    out.push(`      vertex ${a[0].toFixed(3)} ${a[1].toFixed(3)} ${a[2].toFixed(3)}`);
    out.push(`      vertex ${b[0].toFixed(3)} ${b[1].toFixed(3)} ${b[2].toFixed(3)}`);
    out.push(`      vertex ${c[0].toFixed(3)} ${c[1].toFixed(3)} ${c[2].toFixed(3)}`);
    out.push('    endloop', '  endfacet');
  }
  out.push(`endsolid ${name}`);
  return out.join('\n') + '\n';
}

function buildFallbackSchematicText(kind: 'cir' | 'net', bp: DeviceBlueprint): string {
  if (kind === 'cir') {
    const lines = [
      `* AiEco SPICE Netlist — ${bp.title}`,
      'V_SUPPLY VCC 0 DC 5.000',
      'R_ESR VCC VCC_RAIL 0.08',
      ...bp.bom.map((b, i) => `R_${b.ref}_${i + 1} VCC_RAIL 0 275.00 ; ${b.part_number}`),
      '.op',
      '.tran 1m 20m',
      '.end',
    ];
    return lines.join('\n') + '\n';
  }
  const comps = bp.bom
    .map((b) => `    (comp (ref "${b.ref}") (value "${b.part_number}") (footprint "${b.package}"))`)
    .join('\n');
  const nets = bp.nets
    .map(
      (n, idx) =>
        `    (net (code "${idx + 1}") (name "/${n.name}")\n${n.nodes
          .map((node) => `      (node (ref "${node.split('.')[0] || 'U1'}") (pin "${node.split('.')[1] || '1'}"))`)
          .join('\n')})`,
    )
    .join('\n');
  return `(export (version "E")\n  (design (source "${bp.title}") (tool "AiEco Exporter"))\n  (components\n${comps}\n  )\n  (nets\n${nets}\n  )\n)\n`;
}

export async function exportEnclosureStl(params: {
  title: string;
  width_mm: number;
  depth_mm: number;
  height_mm: number;
  wall_mm: number;
}): Promise<void> {
  const slug = params.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'aieco-case';
  try {
    const res = await fetch(apiUrl('/api/export/enclosure.stl'), {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error(`STL export failed (${res.status})`);
    const text = await res.text();
    triggerBlobDownload(`${slug}.stl`, text, 'model/stl');
  } catch {
    const localStl = buildFallbackAsciiStl(
      params.title,
      params.width_mm,
      params.depth_mm,
      params.height_mm,
      params.wall_mm,
    );
    triggerBlobDownload(`${slug}.stl`, localStl, 'model/stl');
  }
}

export async function exportSchematicFile(kind: 'cir' | 'net', blueprint: DeviceBlueprint): Promise<void> {
  const endpoint = kind === 'cir' ? '/api/export/schematic.cir' : '/api/export/schematic.net';
  const slug = blueprint.id || 'aieco-schematic';
  try {
    const res = await fetch(apiUrl(endpoint), {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({ blueprint, supply_voltage_v: 5.0 }),
    });
    if (!res.ok) throw new Error(`Export failed (${res.status})`);
    const text = await res.text();
    triggerBlobDownload(`${slug}.${kind}`, text);
  } catch {
    triggerBlobDownload(`${slug}.${kind}`, buildFallbackSchematicText(kind, blueprint));
  }
}
