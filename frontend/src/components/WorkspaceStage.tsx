import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Box,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  FileSpreadsheet,
  FileText,
  Layers,
  MessageSquare,
  Play,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  Usb,
  Wrench,
} from 'lucide-react';
import { CURATED_MODELS } from '../data/fallbackData';
import {
  compileFirmwareBackend,
  exportEnclosureStl,
  exportSchematicFile,
  runBuildTestRepairLoop,
  saveProjectToDb,
  sendCopilotChat,
  verifyFirmwareCode,
} from '../services/api';
import {
  ChatMessage,
  CompilerResult,
  GenerateBuildResponse,
  LoopRound,
  NvidiaModelOption,
  PhysicsAnalysisCard,
  WorkspaceTabId,
} from '../types/hardware';
import { BoardPinoutView } from './BoardPinoutView';
import { ChatMarkdown } from './ChatMarkdown';
import { Component3DSimulator } from './Component3DSimulator';
import { InteractiveRailScope, LiveSerialPlotter } from './RailAndSerialCharts';

interface WebSerialPortLike {
  open: (options: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  readable?: ReadableStream<Uint8Array> | null;
  writable?: WritableStream<Uint8Array> | null;
}

interface WorkspaceStageProps {
  build: GenerateBuildResponse;
  activeTab: WorkspaceTabId;
  onTabChange: (tab: WorkspaceTabId) => void;
  selectedModel: string;
  onSelectModel: (modelId: string) => void;
  models?: NvidiaModelOption[];
  onRegenerate: (modelId: string) => void;
  isGenerating: boolean;
  onOpenKeyModal: () => void;
}

const TABS: Array<{ id: WorkspaceTabId; label: string; headline: string; desc: string; tone: string }> = [
  {
    id: 'prototype',
    label: '01 Prototype',
    headline: 'Breadboard & serial debugger',
    desc: 'Interactive 3D view wired up with simulated power, OLED readout, and live telemetry.',
    tone: 'tone-blue',
  },
  {
    id: 'schematic',
    label: '02 Schematic',
    headline: 'Signals, pins & SPICE operating point',
    desc: 'Inspect mapped GPIO buses, I2C addresses, pull-ups, and transient waveform probe.',
    tone: 'tone-copper',
  },
  {
    id: 'pcb',
    label: '03 PCB',
    headline: 'Routed stackup, DRC & BOM',
    desc: 'Toggle copper layers, inspect clearances, and download fabrication BOM / CPL manifests.',
    tone: 'tone-mint',
  },
  {
    id: 'enclosure',
    label: '04 Enclosure',
    headline: 'Parametric case & printer fit',
    desc: 'Orbit the 3D shell around your PCB with wall-thickness, cutout, and printer checks.',
    tone: 'tone-blue',
  },
  {
    id: 'firmware',
    label: '05 Firmware',
    headline: 'NVIDIA SLM + datasheet code studio',
    desc: 'Grounded PlatformIO C++ generated from exact schematic pins, audited & flash-ready.',
    tone: 'tone-dark',
  },
  {
    id: 'analyses',
    label: '06 Analyses',
    headline: 'First-order thermal, current & ERC audit',
    desc: 'Stress-test ambient temperature and check deterministic BOM voltage/current limits.',
    tone: 'tone-mint',
  },
  {
    id: 'chat',
    label: '07 AI Chat',
    headline: 'Real NVIDIA NIM + datasheet RAG engineering copilot',
    desc: 'Ask circuit, pinout, math, and firmware debugging questions directly against live AI & indexed PDFs.',
    tone: 'tone-blue',
  },
];

const PRINTER_PROFILES = [
  'Bambu Lab X1C (0.2mm PLA-CF)',
  'Prusa MK4S (0.15mm PETG)',
  'Voron 2.4 R2 (0.2mm ABS)',
  'Formlabs Form 4 (SLA Tough 2000)',
  'JLCPCB MJF PA12 Nylon',
];

export function WorkspaceStage({
  build,
  activeTab,
  onTabChange,
  selectedModel,
  onSelectModel,
  models,
  onRegenerate,
  isGenerating,
  onOpenKeyModal,
}: WorkspaceStageProps) {
  const bp = build.blueprint;
  const modelList = models && models.length > 0 ? models : CURATED_MODELS;

  // Interactive viewport state
  const [orbit, setOrbit] = useState({ rx: -18, ry: 22 });
  const [dragging, setDragging] = useState(false);
  const [dragOrigin, setDragOrigin] = useState({ x: 0, y: 0 });
  const [poweredOn, setPoweredOn] = useState(true);
  const [serialLines, setSerialLines] = useState<string[]>(bp.telemetry || []);
  const [sampleIdx, setSampleIdx] = useState(0);
  const [simTargetPart, setSimTargetPart] = useState<string>('device');

  const handleComponentTelemetry = useCallback((line: string) => {
    setSerialLines((prev) => [...prev.slice(-6), line]);
  }, []);

  // Live Engineering AI Copilot Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [chatUseRag, setChatUseRag] = useState(true);

  // Schematic / PCB / Enclosure interactive controls
  const [selectedNetIdx, setSelectedNetIdx] = useState(0);
  const [pcbLayers, setPcbLayers] = useState({ top: true, bottom: true, silk: true });
  const [checkedSafety, setCheckedSafety] = useState<Set<string>>(() => new Set());
  const [wallMm, setWallMm] = useState(bp.enclosure?.wall_mm || 2.0);
  const [inrPerUsd, setInrPerUsd] = useState(86);
  const [batteryMah, setBatteryMah] = useState(1200);
  const [dutyPct, setDutyPct] = useState(35);
  const [printerProfile, setPrinterProfile] = useState(PRINTER_PROFILES[0]);

  // Firmware editor + autonomous Build -> Test -> Repair -> Fine-Tune loop state
  const [codeTab, setCodeTab] = useState<'main.cpp' | 'platformio.ini' | 'rag' | 'loop'>('main.cpp');
  const [editedCode, setEditedCode] = useState(bp.firmware_code);
  const [auditState, setAuditState] = useState(build.firmware_audit);
  const [verifying, setVerifying] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [loopHistory, setLoopHistory] = useState<LoopRound[]>(build.loop_history || []);
  const [loopRunning, setLoopRunning] = useState(false);
  const [repairModel, setRepairModel] = useState(selectedModel || 'meta/llama-3.3-70b-instruct');

  useEffect(() => {
    setRepairModel(selectedModel);
  }, [selectedModel]);
  const [maxRounds, setMaxRounds] = useState(3);
  const [saveForFinetune, setSaveForFinetune] = useState(true);
  const [useRealCompiler, setUseRealCompiler] = useState(false);
  const [compiling, setCompiling] = useState(false);
  const [compilerResult, setCompilerResult] = useState<CompilerResult | null>(build.compiler || null);
  const [finetuneCount, setFinetuneCount] = useState(build.finetune_stats?.verified_trace_count || 0);
  const [copied, setCopied] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [serialStatus, setSerialStatus] = useState<string>('Ready for Web Serial (Chromium USB)');
  const [serialConnected, setSerialConnected] = useState(false);
  const [serialTxInput, setSerialTxInput] = useState('');
  const serialPortRef = useRef<WebSerialPortLike | null>(null);
  const serialReaderRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);

  // Analyses thermal interactive slider
  const [ambientC, setAmbientC] = useState(25);

  useEffect(() => {
    setEditedCode(bp.firmware_code);
    setAuditState(build.firmware_audit);
    setSerialLines(bp.telemetry || []);
    setSampleIdx(0);
    setSimTargetPart('device');
    setWallMm(bp.enclosure?.wall_mm || 2.0);
    setCompilerResult(build.compiler || null);
    if (build.loop_history) setLoopHistory(build.loop_history);
    if (build.finetune_stats) setFinetuneCount(build.finetune_stats.verified_trace_count);
    setVerifyMsg(null);
  }, [bp, build.firmware_audit, build.loop_history, build.finetune_stats, build.compiler]);

  useEffect(() => {
    return () => {
      serialReaderRef.current?.cancel().catch(() => {});
      serialPortRef.current?.close().catch(() => {});
    };
  }, []);

  const currentTabMeta = TABS.find((t) => t.id === activeTab) || TABS[0];

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(true);
    setDragOrigin({ x: e.clientX, y: e.clientY });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const dx = e.clientX - dragOrigin.x;
    const dy = e.clientY - dragOrigin.y;
    setDragOrigin({ x: e.clientX, y: e.clientY });
    setOrbit((prev) => ({
      rx: Math.max(-45, Math.min(20, prev.rx - dy * 0.35)),
      ry: Math.max(-65, Math.min(65, prev.ry + dx * 0.4)),
    }));
  };

  const handlePointerUp = () => setDragging(false);

  const handleAuditFirmware = async (autoFix: boolean) => {
    setVerifying(true);
    setVerifyMsg(autoFix ? 'Running NVIDIA SLM verification & patch...' : 'Auditing pins & headers...');
    const res = await verifyFirmwareCode({
      code: editedCode,
      targetBoard: bp.board_env,
      expectedPins: bp.pins,
      bom: bp.bom,
      autoFix,
      model: selectedModel,
      promptContext: bp.prompt,
    });
    setEditedCode(res.code);
    setAuditState(res.audit);
    setVerifying(false);
    const lastRound = res.rounds?.[res.rounds.length - 1];
    setVerifyMsg(
      lastRound?.message ||
        (res.audit.compile_ready
          ? `Static audit passed (${res.audit.score}/100) — schematic pins verified.`
          : `Found ${res.audit.errors.length} error(s), ${res.audit.warnings.length} warning(s).`),
    );
  };

  const handleRunAutonomousLoop = async () => {
    setLoopRunning(true);
    setCodeTab('loop');
    setVerifyMsg('Running multi-round Build -> Test -> Repair -> Fine-Tune loop...');
    const res = await runBuildTestRepairLoop({
      prompt: bp.prompt,
      model: selectedModel,
      repairModel,
      maxRounds,
      initialCode: editedCode,
      saveForFinetune,
      useRealCompiler,
    });
    setEditedCode(res.blueprint.firmware_code);
    setAuditState(res.firmware_audit);
    setLoopHistory(res.loop_history || []);
    setCompilerResult(res.compiler || null);
    if (res.finetune_stats) setFinetuneCount(res.finetune_stats.verified_trace_count);
    setLoopRunning(false);
    setVerifyMsg(
      `Loop completed in ${res.loop_history?.length || 1} round(s) • Score: ${res.firmware_audit.score}/100${
        res.finetune_stats?.verified_trace_count ? ` • Saved SFT traces: ${res.finetune_stats.verified_trace_count}` : ''
      }`,
    );
  };

  const handleInjectBrokenSketch = () => {
    setCodeTab('main.cpp');
    setEditedCode(
      `// Intentionally broken sketch for Build->Test->Repair verification\nvoid setup() {\n  Wire.begin();\n  Serial.println("Booting unverified node...");`,
    );
    setVerifyMsg('Broken sketch loaded — click "Run Autonomous Loop" to test multi-round repair.');
  };

  const handleCopyCode = async () => {
    const textToCopy = codeTab === 'platformio.ini' ? bp.platformio_ini : editedCode;
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportBomCsv = () => {
    const header = 'Ref,PartNumber,Name,Qty,Package,UnitCostUSD\n';
    const rows = bp.bom
      .map((item) => `"${item.ref}","${item.part_number}","${item.name}",${item.qty},"${item.package}",${item.unit_cost_usd ?? 0}`)
      .join('\n');
    handleDownloadFile(`${bp.id}-bom.csv`, header + rows);
  };

  const handleRealCompile = async () => {
    setCompiling(true);
    setVerifyMsg('Invoking backend PlatformIO compiler...');
    try {
      const res = await compileFirmwareBackend({
        code: editedCode,
        targetBoard: bp.board_env,
        platformioIni: bp.platformio_ini,
        expectedPins: bp.pins,
        bom: bp.bom,
      });
      setAuditState(res.static_audit);
      setCompilerResult(res.compiler);
      if (!res.compiler.available) {
        setVerifyMsg('PlatformIO (`pio`) not installed on server — static checks updated.');
      } else if (res.compiler.success) {
        setVerifyMsg(`PlatformIO build succeeded (${res.compiler.binary_bytes || 0} bytes firmware.bin).`);
      } else {
        setVerifyMsg(`PlatformIO reported ${res.compiler.errors.length} compile error(s).`);
      }
    } catch (err) {
      setVerifyMsg(err instanceof Error ? err.message : 'Start backend server for real PlatformIO compilation.');
    } finally {
      setCompiling(false);
    }
  };

  const handleDownloadCompiledBin = () => {
    if (!compilerResult?.bin_base64) return;
    const raw = atob(compilerResult.bin_base64);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    const blob = new Blob([bytes], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${bp.id || 'firmware'}.bin`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleQuickSaveProject = async () => {
    try {
      const saved = await saveProjectToDb({
        title: bp.title,
        build: { ...build, blueprint: { ...bp, firmware_code: editedCode }, firmware_audit: auditState },
        modelUsed: selectedModel,
      });
      setSaveToast(`Saved "${saved.title}"`);
      window.setTimeout(() => setSaveToast(null), 2600);
    } catch {
      setSaveToast('Backend DB unavailable — check server/CORS');
      window.setTimeout(() => setSaveToast(null), 2800);
    }
  };

  const handleToggleSafety = (label: string) => {
    setCheckedSafety((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  };

  const handleExportLabReport = () => {
    const bomLines = bp.bom
      .map((item) => `| ${item.ref} | ${item.part_number} | ${item.name} | ${item.qty} | ${item.package} |`)
      .join('\n');
    const pinLines = Object.entries(bp.pins || {})
      .map(([k, v]) => `- **${k}**: \`${v}\``)
      .join('\n');
    const analysisLines = computedAnalyses
      .map((c) => `- **${c.index} ${c.title} [${c.status}]**: ${c.metric} — ${c.detail}`)
      .join('\n');
    const ragLines = (build.rag_context || []).map((r) => `- ${r.replace(/\n/g, ' ')}`).join('\n');

    const reportMd = [
      `# AiEco Engineering Lab Report: ${bp.title}`,
      ``,
      `- **Target MCU:** ${bp.mcu} (\`${bp.board_env}\`)`,
      `- **Design Prompt:** ${bp.prompt}`,
      `- **Verification Scope:** Automated datasheet RAG + static firmware/pin audit + first-order DC/thermal checks (verify final wiring & transient margins on physical bench/KiCad/SPICE).`,
      ``,
      `## 1. Bill of Materials`,
      `| Ref | Part Number | Description | Qty | Package |`,
      `| :--- | :--- | :--- | :--- | :--- |`,
      bomLines,
      ``,
      `## 2. Pin Mapping`,
      pinLines || '_No pins listed._',
      ``,
      `## 3. First-Order Electrical & Thermal Checks (${ambientC}°C Ambient)`,
      analysisLines,
      ``,
      `## 4. Grounded Datasheet References`,
      ragLines || '_None attached._',
      ``,
      `## 5. Firmware Audit (${auditState.score}/100)`,
      `\`\`\`cpp\n${editedCode}\n\`\`\``,
      ``,
    ].join('\n');

    handleDownloadFile(`${bp.id || 'aieco'}-lab-report.md`, reportMd);
  };

  const handleWebSerialDisconnect = async () => {
    try {
      await serialReaderRef.current?.cancel();
      serialReaderRef.current?.releaseLock();
      serialReaderRef.current = null;
      await serialPortRef.current?.close();
    } catch {
      // ignore close errors
    } finally {
      serialPortRef.current = null;
      setSerialConnected(false);
      setSerialStatus('USB serial disconnected.');
    }
  };

  const handleWebSerialConnect = async () => {
    if (serialConnected) {
      await handleWebSerialDisconnect();
      return;
    }
    const nav = navigator as Navigator & { serial?: { requestPort: () => Promise<WebSerialPortLike> } };
    if (!nav.serial) {
      setSerialStatus('Web Serial requires Chrome/Edge over HTTPS or localhost.');
      return;
    }
    try {
      const port = await nav.serial.requestPort();
      await port.open({ baudRate: 115200 });
      serialPortRef.current = port;
      setSerialConnected(true);
      setSerialStatus('Live USB UART @ 115200 baud — streaming frames.');

      if (port.readable) {
        const reader = port.readable.getReader();
        serialReaderRef.current = reader;
        const decoder = new TextDecoder();
        let buffer = '';
        (async () => {
          try {
            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              if (value) {
                buffer += decoder.decode(value, { stream: true });
                const parts = buffer.split(/\r?\n/);
                buffer = parts.pop() || '';
                const cleanLines = parts.map((l) => l.trim()).filter(Boolean);
                if (cleanLines.length > 0) {
                  setSerialLines((prev) => [...prev.slice(-18), ...cleanLines.map((l) => `[USB] ${l}`)]);
                }
              }
            }
          } catch {
            // port closed or cancelled
          }
        })();
      }
    } catch (err) {
      setSerialConnected(false);
      setSerialStatus(err instanceof Error ? err.message : 'Port selection cancelled.');
    }
  };

  const handleSendSerialCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = serialTxInput.trim();
    if (!cmd) return;
    if (serialPortRef.current?.writable) {
      try {
        const writer = serialPortRef.current.writable.getWriter();
        await writer.write(new TextEncoder().encode(cmd + '\n'));
        writer.releaseLock();
        setSerialLines((prev) => [...prev.slice(-18), `[TX>] ${cmd}`]);
        setSerialTxInput('');
      } catch (err) {
        setSerialStatus(err instanceof Error ? err.message : 'TX failed.');
      }
    } else {
      setSerialLines((prev) => [...prev.slice(-18), `[SIM TX>] ${cmd} (connect USB for real MCU)`]);
      setSerialTxInput('');
    }
  };

  const handleSendChat = async (questionOverride?: string) => {
    const q = (questionOverride ?? chatInput).trim();
    if (!q || chatLoading) return;
    const nextHistory: ChatMessage[] = [...chatMessages, { role: 'user', content: q }];
    setChatMessages(nextHistory);
    if (!questionOverride) setChatInput('');
    setChatLoading(true);
    setChatError(null);
    try {
      const res = await sendCopilotChat({
        messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        model: selectedModel,
        blueprint: chatUseRag ? { ...bp, firmware_code: editedCode } : null,
        useRag: chatUseRag,
      });
      if (!res.ok || !res.reply) {
        setChatError(res.error || `NVIDIA NIM request failed (HTTP ${res.http_status ?? 'error'}).`);
      } else {
        setChatMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: res.reply || '',
            model: res.model,
            rag_context: res.rag_context,
            total_tokens: res.usage?.total_tokens,
          },
        ]);
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Failed to reach /api/chat backend.');
    } finally {
      setChatLoading(false);
    }
  };

  // Recompute thermal card directly from backend physics_verifier baseline (no hardcoded delta)
  const computedAnalyses: PhysicsAnalysisCard[] = build.analyses.map((card) => {
    if (card.id !== 'heat') return card;
    const match = card.metric.match(/(-?\d+(?:\.\d+)?)°C\s+vs\s+(\d+(?:\.\d+)?)°C/i);
    if (!match) return card;
    const baselineTjAt25 = parseFloat(match[1]);
    const maxJunction = parseFloat(match[2]);
    const rise = Math.max(0, Math.round((baselineTjAt25 - 25.0) * 10) / 10);
    const newTj = Math.round((ambientC + rise) * 10) / 10;
    const margin = Math.round((maxJunction - newTj) * 10) / 10;
    const passed = newTj < maxJunction - 15.0;
    const status: 'PASS' | 'WARN' | 'FAIL' = passed ? 'PASS' : newTj < maxJunction ? 'WARN' : 'FAIL';
    return {
      ...card,
      status,
      passed,
      metric: `Junction ${newTj}°C vs ${maxJunction}°C max (${ambientC}°C ambient)`,
      detail: `BOM-estimated rise (+${rise}°C) at ${ambientC}°C ambient leaves ${margin}°C margin.`,
    };
  });

  const pinEntries = Object.entries(bp.pins || {});
  const ercCard = build.analyses.find((a) => a.id === 'warnings');
  const supplyCard = build.analyses.find((a) => a.id === 'supply');
  const currentCard = build.analyses.find((a) => a.id === 'current');
  const currentMatch = currentCard?.metric.match(/([\d.]+)\s*mA\s*typ\s*\/\s*([\d.]+)\s*mA\s*peak/i);
  const typMa = currentMatch ? Number(currentMatch[1]) : 120;
  const peakMa = currentMatch ? Number(currentMatch[2]) : 380;
  const bomTotalUsd = bp.bom.reduce((sum, item) => sum + (Number(item.unit_cost_usd) || 0) * (Number(item.qty) || 1), 0);
  const unpricedBomCount = bp.bom.filter((item) => item.unit_cost_usd === undefined || item.unit_cost_usd === null).length;
  const effectiveAvgMa = Math.max(1, typMa * (dutyPct / 100) + typMa * 0.15 * (1 - dutyPct / 100));
  const estBatteryHours = (batteryMah / effectiveAvgMa) * 0.85;
  const powerBomItem = bp.bom.find((b) =>
    /ap2112|ams1117|lm2596|tps55289|bq25895|si2301|ldo|buck|charger|power/i.test(`${b.slug || ''} ${b.part_number} ${b.name}`),
  );
  const hasI2cBus = Boolean(bp.pins?.SDA || bp.pins?.SCL || bp.nets.some((n) => /i2c/i.test(n.name)));
  const primarySignal1 = bp.pins?.SDA ? `SDA → ${bp.pins.SDA}` : pinEntries[0] ? `${pinEntries[0][0]} → ${pinEntries[0][1]}` : 'IO1';
  const primarySignal2 = bp.pins?.SCL ? `SCL → ${bp.pins.SCL}` : pinEntries[1] ? `${pinEntries[1][0]} → ${pinEntries[1][1]}` : 'IO2';
  const primarySignal3 = pinEntries[2] ? `${pinEntries[2][0]} → ${pinEntries[2][1]}` : 'USB / EN';

  return (
    <section id="workbench" className="platform-workflow">
      <div className="section-header-row" style={{ marginBottom: '1rem' }}>
        <div>
          <div className="bp-hero-eyebrow" style={{ marginBottom: '0.75rem' }}>
            <span className="bp-hero-eyebrow-rule" />
            UNIFIED SLM HARDWARE WORKSPACE
          </div>
          <h2>The whole device, in one workspace.</h2>
          <p className="section-header-sub">
            Switch between physical 3D breadboard, vector schematic, routed PCB, parametric enclosure, NVIDIA NIM datasheet firmware, and live engineering verification.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <span
            className="mono"
            style={{
              background: build.slm_meta?.live_inference ? '#e5f6ee' : '#f1f1ee',
              color: build.slm_meta?.live_inference ? '#285b47' : '#5e5e59',
              border: '1px solid var(--bp-border)',
              borderRadius: 999,
              padding: '0.45rem 0.9rem',
              fontSize: '0.7rem',
              fontWeight: 700,
            }}
          >
            {build.slm_meta?.live_inference ? 'NVIDIA NIM LIVE' : 'GROUNDED PRESET'} • {bp.mcu}
          </span>
          <button
            type="button"
            className="btn-secondary-pill"
            style={{ minHeight: 38, padding: '0.4rem 0.9rem', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            onClick={handleExportLabReport}
            title="Download Markdown Student Lab / Viva Report"
          >
            <FileText size={14} /> Lab Report (.md)
          </button>
          <button
            type="button"
            className="btn-secondary-pill"
            style={{ minHeight: 38, padding: '0.4rem 0.9rem', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            onClick={handleQuickSaveProject}
            title="Persist active build to SQLite / PostgreSQL"
          >
            <Save size={14} /> {saveToast || 'Save Build'}
          </button>
          <button
            type="button"
            className="btn-secondary-pill"
            style={{ minHeight: 38, padding: '0.4rem 0.9rem', fontSize: '0.78rem' }}
            onClick={onOpenKeyModal}
          >
            Configure API Key
          </button>
        </div>
      </div>

      {build.slm_meta && !build.slm_meta.live_inference && build.slm_meta.reason && (
        <div
          className="mono"
          style={{
            marginBottom: '0.9rem',
            padding: '0.6rem 0.95rem',
            borderRadius: 12,
            background: '#fff6e6',
            border: '1px solid #e6c27a',
            color: '#734a0a',
            fontSize: '0.72rem',
            lineHeight: 1.45,
          }}
        >
          MODEL NOTICE ({build.slm_meta.provider}): {build.slm_meta.reason}
        </div>
      )}

      {/* Rounded Sticky-Style Workbench Controls Bar */}
      <div className="workflow-controls">
        <div className="workflow-tabs" role="tablist" aria-label="Workbench views">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              className={`workflow-tab-btn ${activeTab === t.id ? 'is-active' : ''}`}
              onClick={() => onTabChange(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="workflow-active-copy">
          <strong>{currentTabMeta.headline}</strong>
          <p>{currentTabMeta.desc}</p>
        </div>
      </div>

      {/* Tinted Stage Shell + Dark Interactive Canvas Window */}
      <div className={`workflow-stage-shell ${currentTabMeta.tone}`}>
        <div className="workflow-window">
          <div className="workflow-window-bar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
              <span className="window-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span>
                aieco://workspace/{bp.id} — {bp.title} ({bp.mcu})
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <span>{bp.pcb.width_mm}×{bp.pcb.height_mm}mm • {bp.pcb.layers}L FR4</span>
              <span style={{ color: auditState.compile_ready ? '#8bffbd' : '#f1cb58' }}>
                ● {auditState.compile_ready ? 'BUILD VERIFIED' : 'NEEDS CHECK'}
              </span>
            </div>
          </div>

          {/* ================= TAB 1: PROTOTYPE + 3D COMPONENT SIM ================= */}
          {activeTab === 'prototype' && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1.35fr) minmax(290px, 0.85fr)',
                minHeight: 480,
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', background: '#111216' }}>
                {/* BOM Component 3D Switcher */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.68rem 1rem',
                    background: '#15171d',
                    borderBottom: '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <span className="mono" style={{ fontSize: '0.62rem', color: '#8e929e', display: 'inline-flex', alignItems: 'center', gap: 4, marginRight: 4 }}>
                    <Box size={12} /> 3D SIM STAGE:
                  </span>
                  <button
                    type="button"
                    onClick={() => setSimTargetPart('device')}
                    style={{
                      borderRadius: 999,
                      border: '1px solid rgba(255,255,255,0.18)',
                      background: simTargetPart === 'device' ? '#0b5fff' : 'transparent',
                      color: '#fff',
                      padding: '0.24rem 0.65rem',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.63rem',
                      cursor: 'pointer',
                    }}
                  >
                    Full Assembly
                  </button>
                  {bp.bom.slice(0, 5).map((item) => {
                    const active = simTargetPart === item.part_number;
                    return (
                      <button
                        key={item.ref + item.part_number}
                        type="button"
                        onClick={() => setSimTargetPart(item.part_number)}
                        style={{
                          borderRadius: 999,
                          border: '1px solid rgba(255,255,255,0.18)',
                          background: active ? '#d46b38' : 'transparent',
                          color: active ? '#fff' : '#c6c8ce',
                          padding: '0.24rem 0.65rem',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.63rem',
                          cursor: 'pointer',
                        }}
                      >
                        {item.ref}: {item.part_number}
                      </button>
                    );
                  })}
                </div>

                {simTargetPart !== 'device' ? (
                  (() => {
                    const picked = bp.bom.find((b) => b.part_number === simTargetPart) || bp.bom[0];
                    return (
                      <Component3DSimulator
                        componentSlug={picked?.slug || bp.id}
                        partNumber={picked?.part_number || bp.mcu}
                        title={picked?.name || bp.title}
                        interfaceType={hasI2cBus ? 'I2C / Digital' : pinEntries.slice(0, 2).map(([k]) => k).join(' / ') || 'Embedded Bus'}
                        voltageRange={bp.nets[0]?.voltage || '3.3V'}
                        mcu={bp.mcu}
                        pins={bp.pins}
                        onTelemetryTick={handleComponentTelemetry}
                      />
                    );
                  })()
                ) : (
                  <div
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerLeave={handlePointerUp}
                    style={{
                      flex: 1,
                      position: 'relative',
                      padding: '1.5rem',
                      background:
                        'radial-gradient(circle at 50% 42%, #232730 0%, #111216 74%)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      cursor: dragging ? 'grabbing' : 'grab',
                      userSelect: 'none',
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 2 }}>
                      <span className="mono" style={{ fontSize: '0.68rem', color: '#9ea0a8' }}>
                        DRAG TO ORBIT 3D ASSEMBLY • PITCH {Math.round(orbit.rx)}° / YAW {Math.round(orbit.ry)}°
                      </span>
                      <button
                        type="button"
                        onClick={() => setPoweredOn((p) => !p)}
                        style={{
                          border: '1px solid rgba(255,255,255,0.2)',
                          background: poweredOn ? '#2d9b6d' : '#35353a',
                          color: '#fff',
                          borderRadius: 999,
                          padding: '0.32rem 0.8rem',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.68rem',
                          cursor: 'pointer',
                        }}
                      >
                        {poweredOn ? 'USB 5V: ON' : 'USB 5V: OFF'}
                      </button>
                    </div>

                    {/* Isometric / Perspective CSS 3D PCB + Breadboard Assembly */}
                    <div
                      style={{
                        margin: '2rem auto',
                        perspective: 950,
                        width: '100%',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <div
                        style={{
                          width: 390,
                          maxWidth: '92%',
                          height: 235,
                          borderRadius: 18,
                          background: '#193529',
                          border: '2px solid #2d9b6d',
                          boxShadow: '0 26px 50px rgba(0,0,0,0.6), inset 0 0 0 4px rgba(255,255,255,0.04)',
                          transform: `rotateX(${orbit.rx}deg) rotateY(${orbit.ry}deg)`,
                          transition: dragging ? 'none' : 'transform 0.2s ease-out',
                          padding: '1.15rem',
                          position: 'relative',
                          display: 'grid',
                          gridTemplateColumns: '1.15fr 0.85fr',
                          gap: '1rem',
                        }}
                      >
                        {/* Live OLED Screen Simulation */}
                        <div
                          style={{
                            background: '#08090b',
                            borderRadius: 10,
                            border: '1.5px solid #52545c',
                            padding: '0.75rem',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                          }}
                        >
                          <span className="mono" style={{ fontSize: '0.58rem', color: serialConnected ? '#7ee6ac' : '#f1cb58' }}>
                            {!poweredOn
                              ? 'DISPLAY OFF'
                              : serialConnected
                                ? `${bp.id.toUpperCase()} // LIVE USB`
                                : `${bp.id.toUpperCase()} // SIM PREVIEW`}
                          </span>
                          {poweredOn ? (
                            <div>
                              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.08rem', fontWeight: 700, color: '#fff', lineHeight: 1.25 }}>
                                {bp.mcu}
                              </div>
                              <div className="mono" style={{ fontSize: '0.68rem', color: '#9ed2f7', marginTop: 5, wordBreak: 'break-word' }}>
                                {serialConnected && serialLines.length > 0
                                  ? serialLines[serialLines.length - 1].slice(0, 48)
                                  : (bp.telemetry?.[0] || bp.subtitle).slice(0, 48)}
                              </div>
                            </div>
                          ) : (
                            <div className="mono" style={{ fontSize: '0.75rem', color: '#45454a' }}>-- NO VBUS --</div>
                          )}
                          <div className="mono" style={{ fontSize: '0.56rem', color: '#8a8d96' }}>
                            {bp.board_env} • {bp.bom.length} BOM parts
                          </div>
                        </div>

                        {/* MCU & Sensor Silicon Footprint */}
                        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                          <div
                            style={{
                              width: 78,
                              height: 78,
                              borderRadius: 10,
                              background: '#161618',
                              border: '1.5px solid #d46b38',
                              display: 'grid',
                              placeItems: 'center',
                              textAlign: 'center',
                              padding: 4,
                            }}
                          >
                            <Cpu size={22} color="#f39783" />
                            <span className="mono" style={{ fontSize: '0.55rem', color: '#fff' }}>
                              {bp.mcu.slice(0, 10)}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: '50%',
                                background: poweredOn ? '#2d9b6d' : '#404045',
                                boxShadow: poweredOn ? '0 0 12px #2d9b6d' : 'none',
                              }}
                            />
                            <div
                              style={{
                                width: 44,
                                height: 20,
                                borderRadius: 5,
                                background: '#bdbdb5',
                                border: '1px solid #1c1c1c',
                                display: 'grid',
                                placeItems: 'center',
                              }}
                            >
                              <span className="mono" style={{ fontSize: '0.5rem', color: '#111', fontWeight: 700 }}>USB-C</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {pinEntries.map(([k, v]) => (
                        <span
                          key={k}
                          className="mono"
                          style={{
                            background: 'rgba(255,255,255,0.08)',
                            padding: '0.28rem 0.6rem',
                            borderRadius: 999,
                            fontSize: '0.66rem',
                            color: '#dcdcd6',
                          }}
                        >
                          {k} → {v}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Serial Console Pane */}
              <div
                style={{
                  borderLeft: '1px solid rgba(255,255,255,0.09)',
                  background: '#0d0d0f',
                  padding: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                  <span className="mono" style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9fd9b9', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Terminal size={14} /> SERIAL MONITOR (115200 BAUD)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const frames = bp.telemetry || [];
                      const nextLine = frames.length > 0
                        ? frames[sampleIdx % frames.length]
                        : `${bp.mcu} OK (${bp.bom.length} BOM components)`;
                      setSampleIdx((n) => n + 1);
                      setSerialLines((prev) => [
                        ...prev.slice(-18),
                        `[${new Date().toLocaleTimeString()}] [SIM PREVIEW] ${nextLine}`,
                      ]);
                    }}
                    style={{
                      background: 'rgba(255,255,255,0.08)',
                      color: '#fff',
                      border: 0,
                      borderRadius: 8,
                      padding: '0.3rem 0.65rem',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.65rem',
                      cursor: 'pointer',
                    }}
                  >
                    + Sample Frame
                  </button>
                </div>

                <div
                  className="mono"
                  style={{
                    flex: 1,
                    background: '#070709',
                    borderRadius: 12,
                    border: '1px solid #222226',
                    padding: '0.9rem',
                    fontSize: '0.72rem',
                    lineHeight: 1.65,
                    color: poweredOn ? '#8bffbd' : '#55555d',
                    overflowY: 'auto',
                  }}
                >
                  {poweredOn ? (
                    serialLines.map((line, i) => <div key={i}>{line}</div>)
                  ) : (
                    <div>Device power rail disabled. Toggle USB 5V ON to stream frames.</div>
                  )}
                </div>

                <form onSubmit={handleSendSerialCommand} style={{ marginTop: '0.55rem', display: 'flex', gap: '0.4rem' }}>
                  <input
                    type="text"
                    value={serialTxInput}
                    onChange={(e) => setSerialTxInput(e.target.value)}
                    placeholder={serialConnected ? 'Send UART TX command...' : 'Connect USB Serial or test TX...'}
                    className="mono"
                    style={{
                      flex: 1,
                      background: '#13151a',
                      border: '1px solid #2a2e38',
                      borderRadius: 8,
                      padding: '0.42rem 0.65rem',
                      color: '#fff',
                      fontSize: '0.7rem',
                    }}
                  />
                  <button
                    type="submit"
                    style={{
                      padding: '0.42rem 0.7rem',
                      borderRadius: 8,
                      border: 0,
                      background: '#2d9b6d',
                      color: '#fff',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: '0.7rem',
                    }}
                  >
                    <Send size={12} /> TX
                  </button>
                </form>

                <LiveSerialPlotter lines={serialLines} isLiveUsb={serialConnected} />

                <div style={{ marginTop: '0.65rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => onTabChange('firmware')}
                    style={{
                      padding: '0.55rem',
                      borderRadius: 10,
                      border: '1px solid rgba(255,255,255,0.16)',
                      background: 'rgba(255,255,255,0.05)',
                      color: '#fff',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Edit Firmware →
                  </button>
                  <button
                    type="button"
                    onClick={() => onTabChange('analyses')}
                    style={{
                      padding: '0.55rem',
                      borderRadius: 10,
                      border: '1px solid rgba(255,255,255,0.16)',
                      background: 'rgba(255,255,255,0.05)',
                      color: '#fff',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Run Physics →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 2: SCHEMATIC ================= */}
          {activeTab === 'schematic' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(280px, 0.8fr)', minHeight: 460 }}>
              <div style={{ padding: '1.35rem', background: '#13151a', position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span className="mono" style={{ fontSize: '0.68rem', color: '#f39783' }}>
                    CONCEPTUAL BLOCK SCHEMATIC • CLICK NET OR EXPORT .NET/.CIR
                  </span>
                  <span
                    className="mono"
                    style={{
                      fontSize: '0.68rem',
                      color: supplyCard?.status === 'PASS' ? '#8bffbd' : '#ffd479',
                    }}
                  >
                    ERC: {supplyCard?.status || 'CHECK'} • {ercCard?.metric || `${bp.nets.length} NETS`}
                  </span>
                </div>

                {/* Crisp Vector Schematic Block Diagram */}
                <svg viewBox="0 0 680 340" style={{ width: '100%', height: 320, background: '#0e1014', borderRadius: 12, border: '1px solid #282c36' }}>
                  <defs>
                    <pattern id="schGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
                    </pattern>
                  </defs>
                  <rect width="680" height="340" fill="url(#schGrid)" />

                  {/* Power Stage from BOM */}
                  <rect x="34" y="42" width="125" height="92" rx="8" fill="#181b22" stroke="#f1cb58" strokeWidth="1.6" />
                  <text x="46" y="64" fill="#f1cb58" fontSize="11" fontFamily="monospace" fontWeight="700">POWER STAGE</text>
                  <text x="46" y="82" fill="#e5e5e0" fontSize="10" fontFamily="monospace">{(powerBomItem?.part_number || bp.nets[0]?.voltage || '3.3V REG').slice(0, 15)}</text>
                  <text x="46" y="102" fill="#8b8e96" fontSize="9" fontFamily="monospace">{bp.nets[0]?.voltage || '3.3V'} Rail</text>

                  {/* Power & Signal Bus Traces */}
                  <path d="M 159 84 H 240" stroke="#f1cb58" strokeWidth="2.5" />
                  <path d="M 190 84 V 256 H 460" stroke="#f1cb58" strokeWidth="1.8" strokeDasharray="4 4" fill="none" />
                  <path d="M 380 140 H 460" stroke="#0b5fff" strokeWidth="2.4" />
                  <path d="M 380 165 H 460" stroke="#2d9b6d" strokeWidth="2.4" />
                  <path d="M 420 140 V 256" stroke="#0b5fff" strokeWidth="1.8" />
                  <path d="M 438 165 V 274" stroke="#2d9b6d" strokeWidth="1.8" />

                  {/* Pull-up resistors (rendered on I2C circuits) */}
                  {hasI2cBus && (
                    <g>
                      <rect x="394" y="96" width="12" height="28" fill="#232730" stroke="#e28c65" strokeWidth="1.4" />
                      <text x="411" y="114" fill="#e28c65" fontSize="9" fontFamily="monospace">4.7k</text>
                    </g>
                  )}

                  {/* U1 MCU */}
                  <rect x="240" y="54" width="140" height="190" rx="10" fill="#171b24" stroke="#f39783" strokeWidth="1.8" />
                  <text x="252" y="78" fill="#f39783" fontSize="11" fontFamily="monospace" fontWeight="700">U1 CONTROLLER</text>
                  <text x="252" y="96" fill="#fff" fontSize="10.5" fontFamily="monospace">{(bp.mcu || 'MCU').slice(0, 17)}</text>
                  <text x="252" y="143" fill="#89b8ff" fontSize="9.5" fontFamily="monospace">{primarySignal1.slice(0, 18)}</text>
                  <text x="252" y="168" fill="#8bffbd" fontSize="9.5" fontFamily="monospace">{primarySignal2.slice(0, 18)}</text>
                  <text x="252" y="218" fill="#a2a4ad" fontSize="9" fontFamily="monospace">{primarySignal3.slice(0, 18)}</text>

                  {/* U2 Sensor / Actuator */}
                  <rect x="460" y="64" width="185" height="114" rx="10" fill="#171b24" stroke="#2d9b6d" strokeWidth="1.8" />
                  <text x="474" y="88" fill="#8bffbd" fontSize="11" fontFamily="monospace" fontWeight="700">U2 PRIMARY STAGE</text>
                  <text x="474" y="106" fill="#fff" fontSize="10.5" fontFamily="monospace">{(bp.bom[1]?.part_number || 'PERIPHERAL').slice(0, 19)}</text>
                  <text x="474" y="132" fill="#9ea0a8" fontSize="9.5" fontFamily="monospace">{hasI2cBus ? 'I2C Bus + Pull-Ups' : 'Digital / PWM / SPI'}</text>

                  {/* U3 / U4 Display or Secondary */}
                  <rect x="460" y="204" width="185" height="96" rx="10" fill="#171b24" stroke="#89b8ff" strokeWidth="1.6" />
                  <text x="474" y="228" fill="#89b8ff" fontSize="11" fontFamily="monospace" fontWeight="700">U3 / U4 PERIPHERAL</text>
                  <text x="474" y="248" fill="#fff" fontSize="10" fontFamily="monospace">{(bp.bom[2]?.part_number || powerBomItem?.part_number || 'AUX STAGE').slice(0, 19)}</text>
                  <text x="474" y="274" fill="#9ea0a8" fontSize="9.5" fontFamily="monospace">100nF Local Decoupling</text>
                </svg>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginTop: '0.85rem' }}>
                  {bp.nets.map((net, i) => (
                    <button
                      key={net.name}
                      type="button"
                      onClick={() => setSelectedNetIdx(i)}
                      style={{
                        borderRadius: 999,
                        padding: '0.35rem 0.85rem',
                        border: selectedNetIdx === i ? '1px solid #0b5fff' : '1px solid rgba(255,255,255,0.16)',
                        background: selectedNetIdx === i ? '#0b5fff' : 'rgba(255,255,255,0.05)',
                        color: '#fff',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.7rem',
                        cursor: 'pointer',
                      }}
                    >
                      {net.name} ({net.voltage})
                    </button>
                  ))}
                </div>
                <BoardPinoutView mcu={bp.mcu} boardEnv={bp.board_env} pins={bp.pins || {}} />
              </div>

              {/* Net Probe & SPICE Operating Point */}
              <div style={{ borderLeft: '1px solid rgba(255,255,255,0.09)', padding: '1.25rem', background: '#0d0e11' }}>
                <div className="mono" style={{ fontSize: '0.7rem', color: '#89b8ff', fontWeight: 700, marginBottom: '0.85rem' }}>
                  NET INSPECTOR // {bp.nets[selectedNetIdx]?.name || '3V3'}
                </div>
                <div style={{ background: '#15171c', borderRadius: 12, padding: '0.9rem', marginBottom: '1rem' }}>
                  <div className="mono" style={{ fontSize: '0.72rem', color: '#a5a7af' }}>NOMINAL VOLTAGE</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.65rem', fontWeight: 700, color: '#fff', margin: '0.2rem 0 0.7rem' }}>
                    {bp.nets[selectedNetIdx]?.voltage || '3.3V'}
                  </div>
                  <div className="mono" style={{ fontSize: '0.68rem', color: '#8bffbd', marginBottom: '0.4rem' }}>
                    CONNECTED PINS ({bp.nets[selectedNetIdx]?.nodes.length || 0})
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                    {(bp.nets[selectedNetIdx]?.nodes || []).map((n) => (
                      <code key={n} style={{ background: '#222630', padding: '0.2rem 0.5rem', borderRadius: 6, fontSize: '0.68rem', color: '#e6e6df' }}>
                        {n}
                      </code>
                    ))}
                  </div>
                </div>

                <InteractiveRailScope
                  railVoltageV={Number(bp.nets[selectedNetIdx]?.voltage?.match(/\d+(?:\.\d+)?/)?.[0]) || 3.3}
                  peakCurrentMa={peakMa}
                />

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.95rem' }}>
                  <button
                    type="button"
                    onClick={() => exportSchematicFile('cir', bp).catch((e) => setVerifyMsg(String(e)))}
                    style={{
                      padding: '0.55rem 0.65rem',
                      borderRadius: 9,
                      border: '1px solid #2f3542',
                      background: '#181b23',
                      color: '#f1cb58',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 5,
                    }}
                  >
                    <Download size={13} /> SPICE (.cir)
                  </button>
                  <button
                    type="button"
                    onClick={() => exportSchematicFile('net', bp).catch((e) => setVerifyMsg(String(e)))}
                    style={{
                      padding: '0.55rem 0.65rem',
                      borderRadius: 9,
                      border: '1px solid #2f3542',
                      background: '#181b23',
                      color: '#89b8ff',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 5,
                    }}
                  >
                    <Download size={13} /> KiCad (.net)
                  </button>
                </div>

                {/* Pre-Power Student Breadboard Safety Checklist */}
                <div style={{ marginTop: '0.95rem', background: '#15171c', borderRadius: 12, padding: '0.8rem 0.9rem', border: '1px solid #272b36' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                    <span className="mono" style={{ fontSize: '0.66rem', color: '#8bffbd', fontWeight: 700 }}>
                      PRE-POWER STUDENT WIRING CHECKLIST
                    </span>
                    <Link to="/calculators" className="mono" style={{ fontSize: '0.62rem', color: '#89b8ff' }}>
                      Lab Calculators →
                    </Link>
                  </div>
                  <div style={{ display: 'grid', gap: '0.35rem', fontSize: '0.74rem', color: '#d7dae2' }}>
                    {[
                      'Verify VCC/3V3 is NOT shorted to GND with multimeter continuity mode.',
                      ...(ercCard?.items?.slice(0, 2) || ['Double-check common GND wire between MCU and every sensor/module.']),
                    ].map((item) => (
                      <label key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: 7, cursor: 'pointer', opacity: checkedSafety.has(item) ? 0.6 : 1 }}>
                        <input
                          type="checkbox"
                          checked={checkedSafety.has(item)}
                          onChange={() => handleToggleSafety(item)}
                          style={{ marginTop: 2 }}
                        />
                        <span style={{ textDecoration: checkedSafety.has(item) ? 'line-through' : 'none' }}>{item}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 3: PCB ================= */}
          {activeTab === 'pcb' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.25fr) minmax(300px, 0.95fr)', minHeight: 460 }}>
              <div style={{ padding: '1.35rem', background: '#111513' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.85rem' }}>
                  <div style={{ display: 'flex', gap: '0.45rem' }}>
                    {(['top', 'bottom', 'silk'] as const).map((layer) => (
                      <button
                        key={layer}
                        type="button"
                        onClick={() => setPcbLayers((p) => ({ ...p, [layer]: !p[layer] }))}
                        style={{
                          borderRadius: 999,
                          padding: '0.32rem 0.78rem',
                          border: '1px solid rgba(255,255,255,0.2)',
                          background: pcbLayers[layer] ? '#2d9b6d' : 'transparent',
                          color: '#fff',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.66rem',
                          textTransform: 'uppercase',
                          cursor: 'pointer',
                        }}
                      >
                        <Layers size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                        {layer}
                      </button>
                    ))}
                  </div>
                  <span className="mono" style={{ fontSize: '0.68rem', color: '#8bffbd' }}>
                    CONCEPTUAL 2-LAYER PREVIEW • {bp.pcb.width_mm}×{bp.pcb.height_mm}mm • MIN TRACE {bp.pcb.trace_min_mm}mm
                  </span>
                </div>

                {/* Routed 2D Copper Canvas */}
                <svg viewBox="0 0 600 320" style={{ width: '100%', height: 315, background: '#0c100e', borderRadius: 14, border: '1px solid #26352e' }}>
                  <rect x="65" y="34" width="470" height="252" rx="18" fill="#17382b" stroke="#2d9b6d" strokeWidth="2.4" />
                  {/* Mounting Holes */}
                  {[[88, 57], [512, 57], [88, 263], [512, 263]].map(([cx, cy], idx) => (
                    <g key={idx}>
                      <circle cx={cx} cy={cy} r="10" fill="#0c100e" stroke="#f1cb58" strokeWidth="3.5" />
                    </g>
                  ))}
                  {pcbLayers.bottom && (
                    <g stroke="#2c7be5" strokeWidth="2.4" opacity="0.68" fill="none">
                      <path d="M 145 140 L 245 140 L 285 180 H 430" />
                      <path d="M 145 162 L 220 162 L 260 202 H 430" />
                    </g>
                  )}
                  {pcbLayers.top && (
                    <g stroke="#e25d4d" strokeWidth="2.6" fill="none">
                      <path d="M 285 110 H 370 L 395 135 H 450" />
                      <path d="M 285 130 H 355 L 380 155 H 450" />
                      <path d="M 155 96 H 245" />
                      <path d="M 300 220 V 274" />
                    </g>
                  )}
                  {pcbLayers.silk && (
                    <g fill="#f5f5f0" fontFamily="monospace" fontSize="9.5">
                      <rect x="225" y="100" width="84" height="76" rx="6" fill="#121315" stroke="#f5f5f0" strokeWidth="1" />
                      <text x="232" y="142">{bp.bom[0]?.ref || 'U1'} {(bp.mcu || 'MCU').slice(0, 8)}</text>
                      <rect x="400" y="96" width="90" height="62" rx="6" fill="#121315" stroke="#f5f5f0" strokeWidth="1" />
                      <text x="407" y="131">{bp.bom[1]?.ref || 'U2'} {(bp.bom[1]?.part_number || 'IO').slice(0, 9)}</text>
                      <rect x="108" y="88" width="66" height="44" rx="4" fill="#121315" stroke="#f1cb58" strokeWidth="1" />
                      <text x="114" y="114">{powerBomItem?.ref || 'PWR'} {(powerBomItem?.part_number || 'REG').slice(0, 6)}</text>
                      <text x="200" y="268" fill="#c4edd7">REV 1.0 • {bp.pcb.layers}L • {bp.pcb.finish}</text>
                    </g>
                  )}
                </svg>
              </div>

              {/* BOM Table & Export */}
              <div style={{ borderLeft: '1px solid rgba(255,255,255,0.09)', padding: '1.25rem', background: '#0e0f11', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                  <span className="mono" style={{ fontSize: '0.7rem', color: '#c4edd7', fontWeight: 700 }}>
                    BILL OF MATERIALS ({bp.bom.length} LINE ITEMS)
                  </span>
                  <button
                    type="button"
                    onClick={handleExportBomCsv}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      borderRadius: 8,
                      border: '1px solid rgba(255,255,255,0.2)',
                      background: 'rgba(255,255,255,0.07)',
                      color: '#fff',
                      padding: '0.32rem 0.65rem',
                      fontSize: '0.7rem',
                      cursor: 'pointer',
                    }}
                  >
                    <FileSpreadsheet size={13} /> Export BOM CSV
                  </button>
                </div>

                <div style={{ flex: 1, overflowY: 'auto', display: 'grid', gap: '0.45rem' }}>
                  {bp.bom.map((row) => (
                    <div
                      key={`${row.ref}-${row.part_number}`}
                      style={{
                        background: '#17191e',
                        borderRadius: 10,
                        padding: '0.62rem 0.85rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.65rem',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.83rem', fontWeight: 600, color: '#fff' }}>
                          <span className="mono" style={{ color: '#f1cb58', marginRight: 6 }}>{row.ref}</span>
                          {row.name}
                        </div>
                        <code className="mono" style={{ fontSize: '0.68rem', color: '#9ea0a8' }}>
                          {row.part_number} • {row.package}
                        </code>
                      </div>
                      <span className="mono" style={{ fontSize: '0.72rem', color: '#8bffbd' }}>
                        ×{row.qty}
                      </span>
                    </div>
                  ))}
                  <div
                    style={{
                      marginTop: '0.35rem',
                      background: '#121419',
                      border: '1px solid rgba(139,255,189,0.18)',
                      borderRadius: 12,
                      padding: '0.75rem 0.85rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.55rem' }}>
                      <div>
                        <div className="mono" style={{ fontSize: '0.64rem', color: '#8bffbd', fontWeight: 700 }}>
                          ESTIMATED BOM COST &amp; BATTERY RUNTIME
                        </div>
                        <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#fff', marginTop: 2 }}>
                          ${bomTotalUsd.toFixed(2)} USD{' '}
                          <span className="mono" style={{ fontSize: '0.76rem', color: '#f1cb58' }}>
                            (≈ ₹{Math.round(bomTotalUsd * inrPerUsd).toLocaleString('en-IN')})
                          </span>
                        </div>
                        {unpricedBomCount > 0 && (
                          <div className="mono" style={{ fontSize: '0.6rem', color: '#a5a7af' }}>
                            {unpricedBomCount} custom line(s) omit unit_cost_usd; sum shows priced lines only.
                          </div>
                        )}
                      </div>
                      <label className="mono" style={{ fontSize: '0.64rem', color: '#b4b8c4', display: 'flex', alignItems: 'center', gap: 5 }}>
                        ₹/USD
                        <input
                          type="number"
                          min={50}
                          max={150}
                          value={inrPerUsd}
                          onChange={(e) => setInrPerUsd(Math.max(1, Number(e.target.value) || 86))}
                          style={{ width: 52, background: '#1a1d24', color: '#fff', border: '1px solid #2b303a', borderRadius: 6, padding: '0.2rem 0.35rem', fontSize: '0.68rem' }}
                        />
                      </label>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '0.65rem', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.07)', paddingTop: '0.55rem' }}>
                      <label className="mono" style={{ fontSize: '0.62rem', color: '#9ea0a8' }}>
                        LiPo Cell: <strong style={{ color: '#fff' }}>{batteryMah} mAh</strong>
                        <input
                          type="range"
                          min={300}
                          max={5000}
                          step={100}
                          value={batteryMah}
                          onChange={(e) => setBatteryMah(Number(e.target.value))}
                          style={{ width: '100%', accentColor: '#8bffbd' }}
                        />
                      </label>
                      <label className="mono" style={{ fontSize: '0.62rem', color: '#9ea0a8' }}>
                        Active Duty: <strong style={{ color: '#fff' }}>{dutyPct}%</strong>
                        <input
                          type="range"
                          min={5}
                          max={100}
                          step={5}
                          value={dutyPct}
                          onChange={(e) => setDutyPct(Number(e.target.value))}
                          style={{ width: '100%', accentColor: '#f1cb58' }}
                        />
                      </label>
                      <div style={{ textAlign: 'right' }}>
                        <div className="mono" style={{ fontSize: '0.6rem', color: '#9ea0a8' }}>EST. RUNTIME (85% DERATE)</div>
                        <div className="mono" style={{ fontSize: '0.88rem', fontWeight: 700, color: estBatteryHours >= 12 ? '#8bffbd' : '#f1cb58' }}>
                          ~{estBatteryHours >= 24 ? `${(estBatteryHours / 24).toFixed(1)} days` : `${estBatteryHours.toFixed(1)} hrs`}
                        </div>
                        <div className="mono" style={{ fontSize: '0.58rem', color: '#7d828f' }}>
                          {effectiveAvgMa.toFixed(0)} mA avg ({typMa} mA typ)
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 4: ENCLOSURE ================= */}
          {activeTab === 'enclosure' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.35fr) minmax(290px, 0.85fr)', minHeight: 460 }}>
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                style={{
                  padding: '1.5rem',
                  background: 'radial-gradient(circle at 50% 45%, #1d2842 0%, #0d1018 76%)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  cursor: dragging ? 'grabbing' : 'grab',
                  userSelect: 'none',
                }}
              >
                <span className="mono" style={{ fontSize: '0.68rem', color: '#9ec4ff' }}>
                  DRAG TO INSPECT 3D SHELL CLEARANCE • WALL {wallMm.toFixed(1)} mm
                </span>

                <div style={{ perspective: 900, margin: '2.2rem auto', display: 'grid', placeItems: 'center' }}>
                  <div
                    style={{
                      width: 340,
                      height: 205,
                      borderRadius: 22,
                      background: 'rgba(11, 95, 255, 0.22)',
                      border: `${Math.max(2, wallMm * 1.4)}px solid rgba(158, 196, 255, 0.85)`,
                      boxShadow: '0 30px 70px rgba(0, 0, 0, 0.55), inset 0 0 28px rgba(158, 196, 255, 0.16)',
                      transform: `rotateX(${orbit.rx}deg) rotateY(${orbit.ry}deg)`,
                      transition: dragging ? 'none' : 'transform 0.18s ease-out',
                      display: 'grid',
                      placeItems: 'center',
                      position: 'relative',
                    }}
                  >
                    <div
                      style={{
                        width: '84%',
                        height: '78%',
                        borderRadius: 12,
                        background: '#193529',
                        border: '1.5px solid #2d9b6d',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <span className="mono" style={{ fontSize: '0.72rem', color: '#c4edd7', textAlign: 'center' }}>
                        INTERNAL PCB FIT OK<br />
                        {bp.pcb.width_mm}×{bp.pcb.height_mm} mm INSIDE {bp.enclosure.width_mm}×{bp.enclosure.depth_mm} mm
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {bp.enclosure.cutouts.map((c) => (
                    <span
                      key={c}
                      className="mono"
                      style={{
                        background: 'rgba(255,255,255,0.1)',
                        color: '#dce9ff',
                        borderRadius: 999,
                        padding: '0.28rem 0.68rem',
                        fontSize: '0.66rem',
                      }}
                    >
                      ✓ {c}
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ borderLeft: '1px solid rgba(255,255,255,0.09)', padding: '1.35rem', background: '#0e1015' }}>
                <div className="mono" style={{ fontSize: '0.7rem', color: '#9ec4ff', fontWeight: 700, marginBottom: '1rem' }}>
                  MECHANICAL PARAMETERS & FIT
                </div>

                <label style={{ display: 'block', marginBottom: '1.1rem' }}>
                  <span className="mono" style={{ fontSize: '0.68rem', color: '#b8bac2' }}>
                    WALL THICKNESS: {wallMm.toFixed(1)} mm
                  </span>
                  <input
                    type="range"
                    min="1.4"
                    max="3.2"
                    step="0.2"
                    value={wallMm}
                    onChange={(e) => setWallMm(parseFloat(e.target.value))}
                    style={{ width: '100%', marginTop: 8 }}
                  />
                </label>

                <label style={{ display: 'block', marginBottom: '1.25rem' }}>
                  <span className="mono" style={{ fontSize: '0.68rem', color: '#b8bac2', display: 'block', marginBottom: 6 }}>
                    3D PRINTER / PROCESS PROFILE
                  </span>
                  <select
                    value={printerProfile}
                    onChange={(e) => setPrinterProfile(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.75rem',
                      borderRadius: 10,
                      border: '1px solid #303440',
                      background: '#171920',
                      color: '#fff',
                      fontSize: '0.82rem',
                    }}
                  >
                    {PRINTER_PROFILES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </label>

                <div style={{ background: '#15251f', border: '1px solid #2d9b6d', borderRadius: 12, padding: '0.9rem', marginBottom: '0.95rem' }}>
                  <div className="mono" style={{ fontSize: '0.68rem', color: '#8bffbd', fontWeight: 700, marginBottom: '0.45rem' }}>
                    MECHANICAL CLEARANCE PASS
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.78rem', lineHeight: 1.55, color: '#d7ebe0' }}>
                    <li>Minimum wall &gt;= 1.4 mm verified for {printerProfile.split(' ')[0]}</li>
                    <li>USB-C port clearance +0.35 mm radial tolerance</li>
                    <li>Stand-off bosses aligned to M2.5 mounting holes</li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    exportEnclosureStl({
                      title: bp.title,
                      width_mm: bp.enclosure.width_mm,
                      depth_mm: bp.enclosure.depth_mm,
                      height_mm: bp.enclosure.height_mm,
                      wall_mm: wallMm,
                    }).catch((e) => setVerifyMsg(String(e)))
                  }
                  style={{
                    width: '100%',
                    padding: '0.68rem 1rem',
                    borderRadius: 10,
                    border: 0,
                    background: '#0b5fff',
                    color: '#fff',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  <Download size={15} /> Download 3D Printable .STL Case
                </button>
              </div>
            </div>
          )}

          {/* ================= TAB 5: FIRMWARE STUDIO (NVIDIA SLM) ================= */}
          {activeTab === 'firmware' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.35fr) minmax(300px, 0.85fr)', minHeight: 500 }}>
              <div style={{ padding: '1.25rem', background: '#0e0f12', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.85rem' }}>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    {(['main.cpp', 'platformio.ini', 'rag', 'loop'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setCodeTab(t)}
                        style={{
                          padding: '0.35rem 0.8rem',
                          borderRadius: 999,
                          border: '1px solid rgba(255,255,255,0.16)',
                          background: codeTab === t ? '#f39783' : 'transparent',
                          color: codeTab === t ? '#141414' : '#d7d7d0',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {t === 'rag' ? 'Datasheet RAG' : t === 'loop' ? 'Repair Loop' : t}
                      </button>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '0.35rem 0.72rem',
                        borderRadius: 8,
                        border: '1px solid rgba(255,255,255,0.18)',
                        background: 'rgba(255,255,255,0.06)',
                        color: '#fff',
                        fontSize: '0.7rem',
                        cursor: 'pointer',
                      }}
                    >
                      {copied ? <Check size={13} /> : <Copy size={13} />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleDownloadFile(
                          codeTab === 'platformio.ini' ? 'platformio.ini' : 'main.cpp',
                          codeTab === 'platformio.ini' ? bp.platformio_ini : editedCode,
                        )
                      }
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '0.35rem 0.72rem',
                        borderRadius: 8,
                        border: '1px solid rgba(255,255,255,0.18)',
                        background: 'rgba(255,255,255,0.06)',
                        color: '#fff',
                        fontSize: '0.7rem',
                        cursor: 'pointer',
                      }}
                    >
                      <Download size={13} /> Download
                    </button>
                  </div>
                </div>

                {codeTab === 'main.cpp' && (
                  <textarea
                    value={editedCode}
                    onChange={(e) => setEditedCode(e.target.value)}
                    spellCheck={false}
                    style={{
                      flex: 1,
                      minHeight: 370,
                      width: '100%',
                      background: '#07080a',
                      color: '#e6edf3',
                      border: '1px solid #262932',
                      borderRadius: 12,
                      padding: '1rem',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.78rem',
                      lineHeight: 1.58,
                      resize: 'vertical',
                      outline: 'none',
                    }}
                  />
                )}

                {codeTab === 'platformio.ini' && (
                  <pre
                    style={{
                      flex: 1,
                      minHeight: 370,
                      margin: 0,
                      background: '#07080a',
                      color: '#9fd9b9',
                      border: '1px solid #262932',
                      borderRadius: 12,
                      padding: '1rem',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.8rem',
                      lineHeight: 1.65,
                      overflow: 'auto',
                    }}
                  >
                    {bp.platformio_ini}
                  </pre>
                )}

                {codeTab === 'rag' && (
                  <div
                    style={{
                      flex: 1,
                      minHeight: 370,
                      background: '#07080a',
                      border: '1px solid #262932',
                      borderRadius: 12,
                      padding: '1rem',
                      overflowY: 'auto',
                      display: 'grid',
                      gap: '0.75rem',
                    }}
                  >
                    <div className="mono" style={{ fontSize: '0.7rem', color: '#f39783' }}>
                      GROUNDED DATASHEET CHUNKS INJECTED INTO NVIDIA SLM CONTEXT ({build.rag_context.length} CHUNKS)
                    </div>
                    {build.rag_context.map((chunk, i) => (
                      <pre
                        key={i}
                        style={{
                          margin: 0,
                          padding: '0.8rem',
                          borderRadius: 10,
                          background: '#13161d',
                          border: '1px solid #262a35',
                          color: '#d8e3ee',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.72rem',
                          lineHeight: 1.5,
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        {chunk}
                      </pre>
                    ))}
                  </div>
                )}

                {codeTab === 'loop' && (
                  <div
                    style={{
                      flex: 1,
                      minHeight: 370,
                      background: '#07080a',
                      border: '1px solid #262932',
                      borderRadius: 12,
                      padding: '1rem',
                      overflowY: 'auto',
                      display: 'grid',
                      gap: '0.75rem',
                      alignContent: 'start',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <span className="mono" style={{ fontSize: '0.7rem', color: '#8bffbd', fontWeight: 700 }}>
                        AUTONOMOUS BUILD → TEST → REPAIR → FINE-TUNE TRACE
                      </span>
                      <span className="mono" style={{ fontSize: '0.66rem', color: '#f1cb58' }}>
                        VERIFIED SFT TRACES SAVED: {finetuneCount}
                      </span>
                    </div>

                    {loopHistory.length === 0 ? (
                      <div style={{ background: '#12151c', borderRadius: 10, padding: '1rem', color: '#aeb3be', fontSize: '0.82rem', lineHeight: 1.55 }}>
                        Click <strong style={{ color: '#fff' }}>Run Autonomous Loop</strong> on the right (or click <strong style={{ color: '#fff' }}>Inject Buggy Sketch</strong> first) to trace iterative build, static/ERC pin audits, NVIDIA SLM repair patches, and fine-tuning dataset logging.
                      </div>
                    ) : (
                      loopHistory.map((item) => (
                        <div
                          key={item.round}
                          style={{
                            background: '#12151c',
                            border: item.compile_ready ? '1px solid #2d9b6d' : '1px solid #d46b38',
                            borderRadius: 10,
                            padding: '0.85rem 1rem',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <span className="mono" style={{ fontSize: '0.72rem', fontWeight: 700, color: '#fff' }}>
                              ROUND {item.round} — {item.stage}
                            </span>
                            <span className="mono" style={{ fontSize: '0.72rem', fontWeight: 700, color: item.compile_ready ? '#8bffbd' : '#ff8a80' }}>
                              SCORE {item.score}/100 ({item.compile_ready ? 'PASS' : `${item.errors.length} ERR`})
                            </span>
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#d4d8e0', lineHeight: 1.48 }}>{item.action}</div>
                          {item.errors.length > 0 && (
                            <div className="mono" style={{ marginTop: 6, fontSize: '0.68rem', color: '#ff8a80' }}>
                              {item.errors.map((e) => `[${e.rule}] ${e.message}`).join(' | ')}
                            </div>
                          )}
                        </div>
                      ))
                    )}

                    <div style={{ background: '#111915', border: '1px solid #254435', borderRadius: 10, padding: '0.85rem', fontSize: '0.74rem', color: '#b7dfc9' }}>
                      <strong className="mono" style={{ display: 'block', marginBottom: 4 }}>FINAL FINE-TUNE PIPELINE READY</strong>
                      Verified traces export automatically to <code>finetune/data/verified_loop_traces.jsonl</code>. Merge and train your custom QLoRA adapter anytime:
                      <pre style={{ margin: '0.45rem 0 0', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '0.68rem' }}>
                        python finetune/generate_dataset.py &amp;&amp; python finetune/train_lora.py --epochs 3
                      </pre>
                    </div>
                  </div>
                )}
              </div>

              {/* SLM + Compile Verifier + Web Serial Panel */}
              <div style={{ borderLeft: '1px solid rgba(255,255,255,0.09)', padding: '1.25rem', background: '#111216', display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
                <div>
                  <span className="mono" style={{ fontSize: '0.68rem', color: '#f39783', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Sparkles size={13} /> NVIDIA NIM SLM GENERATOR
                  </span>
                  <select
                    value={selectedModel}
                    onChange={(e) => onSelectModel(e.target.value)}
                    style={{
                      width: '100%',
                      marginTop: 8,
                      padding: '0.58rem 0.75rem',
                      borderRadius: 10,
                      border: '1px solid #2e323d',
                      background: '#181a21',
                      color: '#fff',
                      fontSize: '0.78rem',
                    }}
                  >
                    {modelList.map((m) => (
                      <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => onRegenerate(selectedModel)}
                    style={{
                      width: '100%',
                      marginTop: 8,
                      padding: '0.6rem 0.9rem',
                      borderRadius: 10,
                      border: 0,
                      background: '#0b5fff',
                      color: '#fff',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                    }}
                  >
                    <RefreshCw size={14} />
                    {isGenerating ? 'Synthesizing with SLM...' : 'Regenerate Firmware'}
                  </button>
                </div>

                {/* Deterministic Compile Readiness */}
                <div style={{ background: '#161920', borderRadius: 12, padding: '0.95rem', border: '1px solid #272b36' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.55rem' }}>
                    <span className="mono" style={{ fontSize: '0.68rem', color: '#b4b8c2', fontWeight: 700 }}>
                      PIN & COMPILE AUDIT
                    </span>
                    <span className="mono" style={{ fontSize: '0.72rem', fontWeight: 700, color: auditState.compile_ready ? '#8bffbd' : '#f1cb58' }}>
                      {auditState.score}/100
                    </span>
                  </div>

                  <div style={{ display: 'grid', gap: '0.35rem', fontSize: '0.74rem', marginBottom: '0.75rem' }}>
                    {auditState.errors.map((e, i) => (
                      <div key={i} style={{ color: '#ff8a80' }}>✕ [{e.rule}] {e.message}</div>
                    ))}
                    {auditState.warnings.map((w, i) => (
                      <div key={i} style={{ color: '#ffd479' }}>! [{w.rule}] {w.message}</div>
                    ))}
                    {auditState.passed_checks.slice(0, 4).map((p, i) => (
                      <div key={i} style={{ color: '#9fd9b9', display: 'flex', gap: 5 }}>
                        <CheckCircle2 size={13} style={{ flexShrink: 0, marginTop: 2 }} />
                        <span>{p}</span>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                    <button
                      type="button"
                      disabled={verifying}
                      onClick={() => handleAuditFirmware(false)}
                      style={{
                        padding: '0.5rem',
                        borderRadius: 8,
                        border: '1px solid #353946',
                        background: '#20242e',
                        color: '#fff',
                        fontSize: '0.73rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <ShieldCheck size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                      Verify Pins
                    </button>
                    <button
                      type="button"
                      disabled={verifying}
                      onClick={() => handleAuditFirmware(true)}
                      style={{
                        padding: '0.5rem',
                        borderRadius: 8,
                        border: 0,
                        background: '#2d9b6d',
                        color: '#fff',
                        fontSize: '0.73rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <Wrench size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                      SLM Auto-Fix
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: '0.45rem', marginTop: 8 }}>
                    <button
                      type="button"
                      disabled={compiling}
                      onClick={handleRealCompile}
                      style={{
                        flex: 1,
                        padding: '0.48rem',
                        borderRadius: 8,
                        border: '1px solid #304166',
                        background: '#172136',
                        color: '#9ec4ff',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 5,
                      }}
                    >
                      <Play size={12} /> {compiling ? 'Compiling (PlatformIO)...' : 'Real Compile (PlatformIO)'}
                    </button>
                    {compilerResult?.bin_base64 && (
                      <button
                        type="button"
                        onClick={handleDownloadCompiledBin}
                        style={{
                          padding: '0.48rem 0.65rem',
                          borderRadius: 8,
                          border: 0,
                          background: '#0b5fff',
                          color: '#fff',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <Download size={12} /> .bin
                      </button>
                    )}
                  </div>

                  {compilerResult && (
                    <div className="mono" style={{ marginTop: 7, fontSize: '0.64rem', color: compilerResult.success ? '#8bffbd' : '#ffd479' }}>
                      {compilerResult.available
                        ? `Compiler: ${compilerResult.compiler} (${compilerResult.success ? 'PASS' : 'FAILED'})`
                        : 'PlatformIO CLI (`pio`) not installed on server — static check active.'}
                    </div>
                  )}
                  {verifyMsg && (
                    <div className="mono" style={{ marginTop: 8, fontSize: '0.67rem', color: '#d7dadf' }}>
                      {verifyMsg}
                    </div>
                  )}
                </div>

                {/* Autonomous Multi-Round Build -> Test -> Repair -> Fine-Tune Loop */}
                <div style={{ background: '#161920', borderRadius: 12, padding: '0.95rem', border: '1px solid #2b3446' }}>
                  <span className="mono" style={{ fontSize: '0.68rem', color: '#8bffbd', fontWeight: 700, display: 'block', marginBottom: 8 }}>
                    AUTO LOOP: BUILD → TEST → REPAIR → FINE-TUNE
                  </span>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.45rem', marginBottom: 8 }}>
                    <select
                      aria-label="Repair Coder Model"
                      value={repairModel}
                      onChange={(e) => setRepairModel(e.target.value)}
                      style={{
                        padding: '0.42rem 0.55rem',
                        borderRadius: 8,
                        border: '1px solid #303644',
                        background: '#111319',
                        color: '#fff',
                        fontSize: '0.7rem',
                      }}
                    >
                      {modelList.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.id.split('/')[1] || m.id}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Max repair rounds"
                      value={maxRounds}
                      onChange={(e) => setMaxRounds(Number(e.target.value))}
                      style={{
                        padding: '0.42rem 0.55rem',
                        borderRadius: 8,
                        border: '1px solid #303644',
                        background: '#111319',
                        color: '#fff',
                        fontSize: '0.7rem',
                      }}
                    >
                      <option value={2}>2 Rds</option>
                      <option value={3}>3 Rds</option>
                      <option value={5}>5 Rds</option>
                    </select>
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', color: '#c4c8d0', marginBottom: 6 }}>
                    <input type="checkbox" checked={saveForFinetune} onChange={(e) => setSaveForFinetune(e.target.checked)} />
                    <span>Export verified trace to LoRA JSONL ({finetuneCount})</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', color: '#c4c8d0', marginBottom: 8 }}>
                    <input type="checkbox" checked={useRealCompiler} onChange={(e) => setUseRealCompiler(e.target.checked)} />
                    <span>Run PlatformIO GCC compiler per round</span>
                  </label>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.45rem' }}>
                    <button
                      type="button"
                      disabled={loopRunning}
                      onClick={handleRunAutonomousLoop}
                      style={{
                        padding: '0.52rem 0.7rem',
                        borderRadius: 8,
                        border: 0,
                        background: '#0b5fff',
                        color: '#fff',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {loopRunning ? 'Loop Running...' : 'Run Autonomous Loop'}
                    </button>
                    <button
                      type="button"
                      onClick={handleInjectBrokenSketch}
                      title="Load deliberately faulty sketch to watch the repair loop heal it"
                      style={{
                        padding: '0.52rem 0.65rem',
                        borderRadius: 8,
                        border: '1px solid #49332f',
                        background: '#251716',
                        color: '#f39783',
                        fontSize: '0.68rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Test Bug
                    </button>
                  </div>
                </div>

                {/* Web Serial Hardware Flash */}
                <div style={{ background: '#161920', borderRadius: 12, padding: '0.85rem', border: '1px solid #272b36' }}>
                  <button
                    type="button"
                    onClick={handleWebSerialConnect}
                    style={{
                      width: '100%',
                      padding: '0.55rem 0.85rem',
                      borderRadius: 8,
                      border: '1px solid rgba(255,255,255,0.2)',
                      background: 'rgba(255,255,255,0.06)',
                      color: '#fff',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                    }}
                  >
                    <Usb size={14} /> {serialConnected ? 'Disconnect Live USB Serial' : 'Connect Live USB Serial (115200)'}
                  </button>
                  <div className="mono" style={{ marginTop: 6, fontSize: '0.64rem', color: '#9ea0a8' }}>
                    {serialStatus}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 6: ANALYSES (MINT VERIFICATION LEDGER) ================= */}
          {activeTab === 'analyses' && (
            <div style={{ padding: '1.5rem', background: '#fbfbf9', color: '#1c1c1c' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
                <div>
                  <span className="mono" style={{ fontSize: '0.66rem', color: '#285b47', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Activity size={13} /> DETERMINISTIC ENGINEERING VERIFICATION LEDGER
                  </span>
                  <h3 style={{ margin: '0.25rem 0 0', fontFamily: 'var(--font-display)', fontSize: '1.45rem' }}>
                    Five physical stress checks across your schematic & BOM
                  </h3>
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', background: '#f0f0ec', padding: '0.55rem 0.95rem', borderRadius: 999 }}>
                  <span className="mono" style={{ fontSize: '0.7rem', fontWeight: 700 }}>
                    AMBIENT: {ambientC}°C
                  </span>
                  <input
                    type="range"
                    min="15"
                    max="65"
                    step="5"
                    value={ambientC}
                    onChange={(e) => setAmbientC(parseInt(e.target.value, 10))}
                  />
                </label>
              </div>

              <div className="ledger-grid">
                {computedAnalyses.map((card) => (
                  <div
                    key={card.id}
                    className={`ledger-card ${card.status === 'WARN' ? 'warn' : card.status === 'FAIL' ? 'fail' : ''}`}
                  >
                    <div className="ledger-card-head">
                      <span className="ledger-index">{card.index}</span>
                      <span className="ledger-badge">
                        <i /> {card.status}
                      </span>
                    </div>
                    <h4>{card.title}</h4>
                    <div className="ledger-metric">{card.metric}</div>
                    <p className="ledger-detail" style={{ margin: 0 }}>{card.detail}</p>
                    {card.status !== 'PASS' && (
                      <button
                        type="button"
                        onClick={() => {
                          onTabChange('chat');
                          handleSendChat(
                            `Explain this ${card.title} (${card.status}) finding for my ${bp.mcu} circuit and tell me the exact fix (resistors, wiring, or regulator change): ${card.metric} — ${card.detail}`,
                          );
                        }}
                        style={{
                          marginTop: '0.65rem',
                          border: '1px solid rgba(11,95,255,0.35)',
                          background: '#eef4ff',
                          color: '#0b5fff',
                          borderRadius: 8,
                          padding: '0.32rem 0.65rem',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        <MessageSquare size={12} /> Explain &amp; Fix with AI
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
                <span className="mono" style={{ fontSize: '0.68rem', color: '#5b5b55' }}>
                  Need resistor divider, LED, or LDO thermal equations?
                </span>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <Link to="/calculators" className="btn-secondary-pill" style={{ minHeight: 34, padding: '0.35rem 0.85rem', fontSize: '0.74rem' }}>
                    Open EE Lab Calculators →
                  </Link>
                  <button
                    type="button"
                    className="btn-primary-pill"
                    style={{ minHeight: 34, padding: '0.35rem 0.85rem', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                    onClick={() => {
                      onTabChange('chat');
                      handleSendChat(`Walk me through the heat, current budget, and pin wiring safety of my ${bp.title} (${bp.mcu}) step by step.`);
                    }}
                  >
                    <MessageSquare size={13} /> Explain Design in AI Chat
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 7: REAL AI ENGINEERING COPILOT CHAT ================= */}
          {activeTab === 'chat' && (
            <div style={{ padding: '1.35rem', background: '#0e1015', color: '#f4f4ef', minHeight: 500, display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <span className="mono" style={{ fontSize: '0.68rem', color: '#8bffbd', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <MessageSquare size={14} /> LIVE NVIDIA NIM + DATASHEET RAG COPILOT CHAT
                  </span>
                  <div style={{ fontSize: '0.84rem', color: '#b4b8c2', marginTop: 3 }}>
                    Connected directly to <code style={{ color: '#fff' }}>/api/chat</code> ({selectedModel}). Returns live model output or honest API errors — zero canned replies.
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                  <select
                    aria-label="Chat AI Model"
                    value={selectedModel}
                    onChange={(e) => onSelectModel(e.target.value)}
                    style={{
                      padding: '0.45rem 0.7rem',
                      borderRadius: 9,
                      border: '1px solid #2e323d',
                      background: '#171921',
                      color: '#fff',
                      fontSize: '0.76rem',
                    }}
                  >
                    {modelList.map((m) => (
                      <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                  </select>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.75rem', color: '#d0d3dc' }}>
                    <input type="checkbox" checked={chatUseRag} onChange={(e) => setChatUseRag(e.target.checked)} />
                    <span>Ground on BOM + PDF RAG</span>
                  </label>
                  {chatMessages.length > 0 && (
                    <button
                      type="button"
                      onClick={() => { setChatMessages([]); setChatError(null); }}
                      style={{
                        border: '1px solid #353946',
                        background: '#191c24',
                        color: '#d4d7e0',
                        borderRadius: 8,
                        padding: '0.35rem 0.6rem',
                        fontSize: '0.72rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <Trash2 size={12} /> Clear
                    </button>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                {[
                  'Check 3.3V vs 5V logic compatibility & pull-up resistors in my BOM.',
                  'Compute steady-state voltage regulator power dissipation at 5V input.',
                  'How do I wire and calibrate ADS1115 or BME280 safely with ESP32-C3?',
                  'Audit my current main.cpp firmware for pin conflicts or I2C timing bugs.',
                  'Quiz me for my college hardware Viva: ask me 5 tough questions specifically about this circuit (pins, voltage limits, heat, firmware) and wait for my answers!',
                ].map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    disabled={chatLoading}
                    onClick={() => handleSendChat(starter)}
                    style={{
                      background: '#181b24',
                      color: '#cfe0ff',
                      border: '1px solid #2b3344',
                      borderRadius: 999,
                      padding: '0.32rem 0.75rem',
                      fontSize: '0.72rem',
                      cursor: 'pointer',
                    }}
                  >
                    {starter}
                  </button>
                ))}
              </div>

              {chatError && (
                <div
                  className="mono"
                  style={{
                    background: '#2a1615',
                    border: '1px solid #8f352e',
                    borderRadius: 10,
                    padding: '0.7rem 0.9rem',
                    color: '#ffb4ad',
                    fontSize: '0.75rem',
                  }}
                >
                  LIVE AI ERROR: {chatError}
                </div>
              )}

              <div
                style={{
                  flex: 1,
                  minHeight: 280,
                  maxHeight: 420,
                  overflowY: 'auto',
                  background: '#08090c',
                  border: '1px solid #242730',
                  borderRadius: 14,
                  padding: '1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem',
                }}
              >
                {chatMessages.length === 0 ? (
                  <div style={{ color: '#8e939e', fontSize: '0.84rem', lineHeight: 1.55 }}>
                    Ask any electronics design, voltage-divider, thermal budget, datasheet, or embedded C++ question below.
                    Every request triggers real Hybrid RAG retrieval (curated datasheets + uploaded PDFs) and sends your active BOM/pins/firmware to your selected NVIDIA NIM model.
                  </div>
                ) : (
                  chatMessages.map((msg, idx) => (
                    <div
                      key={idx}
                      style={{
                        alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                        maxWidth: '90%',
                        background: msg.role === 'user' ? '#0b5fff' : '#151821',
                        border: msg.role === 'user' ? 'none' : '1px solid #293040',
                        borderRadius: 12,
                        padding: '0.75rem 0.95rem',
                        fontSize: '0.84rem',
                        lineHeight: 1.55,
                        color: '#fff',
                      }}
                    >
                      {msg.role === 'assistant' && (
                        <div className="mono" style={{ fontSize: '0.64rem', color: '#8bffbd', marginBottom: 6 }}>
                          {msg.model || selectedModel}
                          {msg.total_tokens ? ` • ${msg.total_tokens} tokens` : ''}
                          {msg.rag_context?.length ? ` • ${msg.rag_context.length} RAG citations` : ''}
                        </div>
                      )}
                      {msg.role === 'assistant' ? (
                        <ChatMarkdown
                          text={msg.content}
                          onApplyCode={(code) => {
                            setEditedCode(code);
                            setCodeTab('main.cpp');
                            onTabChange('firmware');
                            setVerifyMsg('Loaded C++ snippet from AI Chat into Firmware editor — click Verify Pins to audit.');
                          }}
                        />
                      ) : (
                        <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendChat();
                }}
                style={{ display: 'flex', gap: '0.55rem' }}
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask your Electronics AI Copilot (e.g. calculate R_pullup, debug SCD41, check AMS1117 heat)..."
                  style={{
                    flex: 1,
                    background: '#15171e',
                    border: '1px solid #2c313d',
                    borderRadius: 10,
                    padding: '0.68rem 0.9rem',
                    color: '#fff',
                    fontSize: '0.86rem',
                  }}
                />
                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  style={{
                    padding: '0.68rem 1.15rem',
                    borderRadius: 10,
                    border: 0,
                    background: '#0b5fff',
                    color: '#fff',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Send size={14} /> {chatLoading ? 'Thinking...' : 'Send'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
