export interface BomItem {
  ref: string;
  slug?: string;
  part_number: string;
  name: string;
  qty: number;
  package: string;
  unit_cost_usd?: number;
}

export interface NetNode {
  name: string;
  voltage: string;
  nodes: string[];
}

export interface PcbSpec {
  width_mm: number;
  height_mm: number;
  layers: number;
  thickness_mm: number;
  trace_min_mm: number;
  drc_errors: number;
  finish: string;
}

export interface EnclosureSpec {
  style: string;
  width_mm: number;
  depth_mm: number;
  height_mm: number;
  wall_mm: number;
  cutouts: string[];
}

export interface DeviceBlueprint {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  mcu: string;
  board_env: string;
  accent: string;
  prompt: string;
  bom: BomItem[];
  pins: Record<string, string>;
  nets: NetNode[];
  pcb: PcbSpec;
  enclosure: EnclosureSpec;
  platformio_ini: string;
  firmware_code: string;
  telemetry: string[];
}

export interface PhysicsAnalysisCard {
  id: string;
  index: string;
  title: string;
  status: 'PASS' | 'WARN' | 'FAIL';
  metric: string;
  detail: string;
  items?: string[];
  passed: boolean;
}

export interface FirmwareDiagnostic {
  rule: string;
  message: string;
}

export interface FirmwareAudit {
  compile_ready: boolean;
  errors: FirmwareDiagnostic[];
  warnings: FirmwareDiagnostic[];
  passed_checks: string[];
  score: number;
}

export interface SlmMeta {
  provider: string;
  model: string;
  live_inference: boolean;
  http_status?: number;
  reason?: string;
  rag_chunks_used?: number;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

export interface LoopRound {
  round: number;
  stage: string;
  score: number;
  compile_ready: boolean;
  errors: FirmwareDiagnostic[];
  warnings: FirmwareDiagnostic[];
  action: string;
}

export interface FinetuneStats {
  verified_traces_file: string;
  verified_trace_count: number;
  base_train_count?: number;
  ready_for_lora: boolean;
}

export interface CompilerResult {
  available: boolean;
  compiler: string;
  success: boolean;
  errors: Array<{ line?: number | null; severity: string; message: string }>;
  warnings: Array<{ line?: number | null; severity: string; message: string }>;
  raw_log: string;
  bin_base64?: string | null;
  binary_bytes?: number;
}

export interface GenerateBuildResponse {
  blueprint: DeviceBlueprint;
  analyses: PhysicsAnalysisCard[];
  firmware_audit: FirmwareAudit;
  rag_context: string[];
  matched_components?: string[];
  slm_meta?: SlmMeta;
  loop_history?: LoopRound[];
  compiler?: CompilerResult | null;
  finetune_record?: {
    saved: boolean;
    trace_id: string;
    verified_trace_count: number;
  } | null;
  finetune_stats?: FinetuneStats;
}

export interface SavedProjectSummary {
  id: string;
  title: string;
  prompt: string;
  board: string;
  model_used?: string | null;
  supply_voltage_v: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface SavedProjectFull extends SavedProjectSummary, GenerateBuildResponse {}

export interface DatasheetDocMeta {
  id: string;
  part_number: string;
  filename: string;
  page_count: number;
  chunk_count: number;
  sha256: string;
  embeddings_generated?: boolean;
  created_at?: string | null;
}

export interface TemplateGalleryItem {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  mcu: string;
  accent: string;
  prompt: string;
}

export interface ComponentPin {
  pin: string;
  function: string;
  type: string;
}

export interface ComponentWiringRow {
  signal: string;
  target: string;
}

export interface ComponentSpecRow {
  label: string;
  value: string;
  cite: string;
}

export interface ComponentMistake {
  title: string;
  detail: string;
}

export interface ComponentFaq {
  q: string;
  a: string;
}

export interface ComponentDetail {
  slug: string;
  part_number: string;
  name: string;
  manufacturer: string;
  category: string;
  accent: string;
  short_summary: string;
  interface: string;
  i2c_address: string | null;
  voltage_range: string;
  supply_v: number;
  logic_v: number;
  current_typ_ma: number;
  current_peak_ma: number;
  theta_ja_c_per_w: number;
  max_junction_c: number;
  package: string;
  library_name: string;
  library_include: string;
  pinout: ComponentPin[];
  wiring: Record<string, ComponentWiringRow[]>;
  code_snippets: Record<string, string>;
  rules_do: string[];
  rules_dont: string[];
  specs: ComponentSpecRow[];
  common_mistakes: ComponentMistake[];
  faqs: ComponentFaq[];
  related_slugs: string[];
  datasheet_url?: string;
}

export interface NvidiaModelOption {
  id: string;
  label: string;
  tier: string;
  best_for: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  model?: string;
  rag_context?: string[];
  total_tokens?: number;
}

export interface ChatApiResponse {
  ok: boolean;
  live_inference: boolean;
  model: string;
  http_status?: number | null;
  reply?: string | null;
  error?: string | null;
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  rag_context?: string[];
}

export interface ModelTestResponse {
  ok: boolean;
  requested_model: string;
  active_model: string;
  http_status?: number | null;
  latency_ms: number;
  sample_reply?: string;
  error?: string;
}

export type WorkspaceTabId =
  | 'prototype'
  | 'schematic'
  | 'pcb'
  | 'enclosure'
  | 'firmware'
  | 'analyses'
  | 'chat';
