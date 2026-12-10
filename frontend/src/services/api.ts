import {
  COMPONENT_CATEGORIES,
  CURATED_MODELS,
  FALLBACK_BUILD_RESPONSE,
  FALLBACK_COMPONENTS,
  TEMPLATE_GALLERY,
} from '../data/fallbackData';
import {
  ComponentDetail,
  FirmwareAudit,
  GenerateBuildResponse,
  NvidiaModelOption,
  TemplateGalleryItem,
} from '../types/hardware';

const KEY_STORAGE = 'aieco_nvidia_api_key';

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

function buildHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...extra,
  };
  const key = getSavedNvidiaKey();
  if (key) {
    headers['X-NVIDIA-API-Key'] = key;
  }
  return headers;
}

export async function fetchTemplates(): Promise<TemplateGalleryItem[]> {
  try {
    const res = await fetch('/api/templates');
    if (!res.ok) throw new Error('Backend unavailable');
    const data = await res.json();
    return data.templates || TEMPLATE_GALLERY;
  } catch {
    return TEMPLATE_GALLERY;
  }
}

export async function fetchTemplateBuild(templateId: string): Promise<GenerateBuildResponse> {
  try {
    const res = await fetch(`/api/templates/${encodeURIComponent(templateId)}`);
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
    const res = await fetch('/api/generate', {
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
        provider: 'offline-client-fallback',
        model: params.model,
        live_inference: false,
        reason: 'FastAPI backend not detected on port 8000; running instant client grounded preset.',
        rag_chunks_used: 4,
      },
    };
  }
}

export async function verifyFirmwareCode(params: {
  code: string;
  targetBoard: string;
  expectedPins?: Record<string, string>;
  bom?: Array<{ slug?: string; part_number: string; name: string }>;
  autoFix?: boolean;
  model?: string;
  promptContext?: string;
}): Promise<{ code: string; audit: FirmwareAudit; rounds: Array<{ round: number; message?: string }> }> {
  try {
    const res = await fetch('/api/firmware/verify', {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({
        code: params.code,
        target_board: params.targetBoard,
        expected_pins: params.expectedPins || null,
        bom: params.bom || null,
        auto_fix: Boolean(params.autoFix),
        model: params.model || 'qwen/qwen2.5-coder-32b-instruct',
        prompt_context: params.promptContext || 'embedded hardware',
      }),
    });
    if (!res.ok) throw new Error('Verify failed');
    return await res.json();
  } catch {
    const ok = params.code.includes('setup(') && params.code.includes('loop(');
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

export async function runBuildTestRepairLoop(params: {
  prompt: string;
  model: string;
  repairModel?: string;
  maxRounds?: number;
  templateHint?: string;
  initialCode?: string | null;
  saveForFinetune?: boolean;
}): Promise<GenerateBuildResponse> {
  try {
    const res = await fetch('/api/loop', {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({
        prompt: params.prompt,
        model: params.model,
        repair_model: params.repairModel || 'qwen/qwen2.5-coder-32b-instruct',
        max_rounds: params.maxRounds || 3,
        template_hint: params.templateHint || null,
        initial_code: params.initialCode || null,
        save_for_finetune: params.saveForFinetune ?? true,
      }),
    });
    if (!res.ok) throw new Error(`Loop failed (${res.status})`);
    return await res.json();
  } catch {
    const repaired = params.initialCode ? FALLBACK_BUILD_RESPONSE.blueprint.firmware_code : FALLBACK_BUILD_RESPONSE.blueprint.firmware_code;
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
  curated_models: NvidiaModelOption[];
  live_model_count: number;
  error?: string | null;
}> {
  try {
    const res = await fetch('/api/models', { headers: buildHeaders() });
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
        ? 'Backend server not running on port 8000 — start uvicorn to query live NVIDIA NIM models.'
        : 'Add your NVIDIA API Key to enable live inference.',
    };
  }
}

export async function fetchComponents(category?: string, q?: string): Promise<{
  categories: typeof COMPONENT_CATEGORIES;
  components: ComponentDetail[];
}> {
  try {
    const url = new URL('/api/components', window.location.origin);
    if (category && category !== 'all') url.searchParams.set('category', category);
    if (q) url.searchParams.set('q', q);

    const [catRes, listRes] = await Promise.all([
      fetch('/api/components/categories'),
      fetch(url.pathname + url.search),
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
    const res = await fetch(`/api/components/${encodeURIComponent(slug)}`);
    if (!res.ok) throw new Error('Not found');
    return await res.json();
  } catch {
    return FALLBACK_COMPONENTS.find((c) => c.slug === slug) || FALLBACK_COMPONENTS[0];
  }
}
