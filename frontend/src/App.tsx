import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { NvidiaKeyModal } from './components/NvidiaKeyModal';
import { SavedProjectsModal } from './components/SavedProjectsModal';
import { SiteFooter } from './components/SiteFooter';
import { FALLBACK_BUILD_RESPONSE, HERO_EXAMPLE_PROMPTS, TEMPLATE_GALLERY, CURATED_MODELS } from './data/fallbackData';
import { ComponentDetailPage } from './pages/ComponentDetailPage';
import { ComponentsCatalogPage } from './pages/ComponentsCatalogPage';
import { HomePage } from './pages/HomePage';
import { LabCalculatorsPage } from './pages/LabCalculatorsPage';
import { SpecialtyPage } from './pages/SpecialtyPage';
import {
  fetchNvidiaModelsStatus,
  fetchTemplateBuild,
  fetchTemplates,
  getSavedNvidiaKey,
  runBuildTestRepairLoop,
} from './services/api';
import { GenerateBuildResponse, NvidiaModelOption, TemplateGalleryItem, WorkspaceTabId } from './types/hardware';

function RouteTabSync({ onSyncTab }: { onSyncTab: (tab: WorkspaceTabId) => void }) {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (pathname === '/electronics' || pathname === '/circuit-design') onSyncTab('schematic');
    else if (pathname === '/mechanical') onSyncTab('enclosure');
    else if (pathname === '/build') onSyncTab('firmware');
    else if (pathname === '/simulate') onSyncTab('prototype');
    else if (pathname === '/perfboard-layout') onSyncTab('pcb');
    else if (pathname === '/chat') onSyncTab('chat');
  }, [pathname, onSyncTab]);

  return null;
}

export default function App() {
  const [prompt, setPrompt] = useState(HERO_EXAMPLE_PROMPTS[0].prompt);
  const [selectedModel, setSelectedModel] = useState('meta/llama-3.3-70b-instruct');
  const [availableModels, setAvailableModels] = useState<NvidiaModelOption[]>(CURATED_MODELS);
  const [templates, setTemplates] = useState<TemplateGalleryItem[]>(TEMPLATE_GALLERY);
  const [build, setBuild] = useState<GenerateBuildResponse>(FALLBACK_BUILD_RESPONSE);
  const [activeTab, setActiveTab] = useState<WorkspaceTabId>('prototype');
  const [isGenerating, setIsGenerating] = useState(false);

  const [keyModalOpen, setKeyModalOpen] = useState(false);
  const [projectsModalOpen, setProjectsModalOpen] = useState(false);
  const [hasKey, setHasKey] = useState(Boolean(getSavedNvidiaKey()));
  const [liveConnected, setLiveConnected] = useState(false);

  useEffect(() => {
    fetchTemplates().then(setTemplates);
    fetchNvidiaModelsStatus().then((res) => {
      setHasKey(res.has_api_key);
      setLiveConnected(res.live_connected);
      if (res.curated_models?.length) {
        setAvailableModels(res.curated_models);
        const ids = new Set(res.curated_models.map((m) => m.id));
        if (res.recommended_model && !ids.has(selectedModel)) {
          setSelectedModel(res.recommended_model);
        }
      }
    });
  }, []);

  const handleGenerateBuild = async (promptText: string, modelId?: string, templateHint?: string) => {
    const modelToUse = modelId || selectedModel;
    setIsGenerating(true);
    const res = await runBuildTestRepairLoop({
      prompt: promptText,
      model: modelToUse,
      repairModel: modelToUse,
      maxRounds: 3,
      templateHint,
      saveForFinetune: true,
    });
    setBuild(res);
    setIsGenerating(false);
  };

  const handleSelectTemplate = async (templateId: string) => {
    setIsGenerating(true);
    const res = await fetchTemplateBuild(templateId);
    setBuild(res);
    setPrompt(res.blueprint.prompt);
    setIsGenerating(false);
  };

  const handleLoadPromptIntoStudio = (nextPrompt: string) => {
    setPrompt(nextPrompt);
    handleGenerateBuild(nextPrompt, selectedModel);
  };

  return (
    <BrowserRouter>
      <RouteTabSync onSyncTab={setActiveTab} />
      <Navbar
        selectedModel={selectedModel}
        hasKey={hasKey}
        liveConnected={liveConnected}
        onOpenKeyModal={() => setKeyModalOpen(true)}
        onOpenProjectsModal={() => setProjectsModalOpen(true)}
      />

      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              prompt={prompt}
              onPromptChange={setPrompt}
              selectedModel={selectedModel}
              onSelectModel={setSelectedModel}
              models={availableModels}
              templates={templates}
              build={build}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              isGenerating={isGenerating}
              onGenerateBuild={handleGenerateBuild}
              onSelectTemplate={handleSelectTemplate}
              onOpenKeyModal={() => setKeyModalOpen(true)}
            />
          }
        />
        <Route
          path="/electronics"
          element={
            <SpecialtyPage
              mode="electronics"
              build={build}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              selectedModel={selectedModel}
              onSelectModel={setSelectedModel}
              models={availableModels}
              isGenerating={isGenerating}
              onGenerateBuild={handleGenerateBuild}
              onOpenKeyModal={() => setKeyModalOpen(true)}
            />
          }
        />
        <Route
          path="/mechanical"
          element={
            <SpecialtyPage
              mode="mechanical"
              build={build}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              selectedModel={selectedModel}
              onSelectModel={setSelectedModel}
              models={availableModels}
              isGenerating={isGenerating}
              onGenerateBuild={handleGenerateBuild}
              onOpenKeyModal={() => setKeyModalOpen(true)}
            />
          }
        />
        <Route
          path="/build"
          element={
            <SpecialtyPage
              mode="build"
              build={build}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              selectedModel={selectedModel}
              onSelectModel={setSelectedModel}
              models={availableModels}
              isGenerating={isGenerating}
              onGenerateBuild={handleGenerateBuild}
              onOpenKeyModal={() => setKeyModalOpen(true)}
            />
          }
        />
        <Route
          path="/simulate"
          element={
            <SpecialtyPage
              mode="simulate"
              build={build}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              selectedModel={selectedModel}
              onSelectModel={setSelectedModel}
              models={availableModels}
              isGenerating={isGenerating}
              onGenerateBuild={handleGenerateBuild}
              onOpenKeyModal={() => setKeyModalOpen(true)}
            />
          }
        />
        <Route
          path="/circuit-design"
          element={
            <SpecialtyPage
              mode="circuit-design"
              build={build}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              selectedModel={selectedModel}
              onSelectModel={setSelectedModel}
              models={availableModels}
              isGenerating={isGenerating}
              onGenerateBuild={handleGenerateBuild}
              onOpenKeyModal={() => setKeyModalOpen(true)}
            />
          }
        />
        <Route
          path="/perfboard-layout"
          element={
            <SpecialtyPage
              mode="perfboard-layout"
              build={build}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              selectedModel={selectedModel}
              onSelectModel={setSelectedModel}
              models={availableModels}
              isGenerating={isGenerating}
              onGenerateBuild={handleGenerateBuild}
              onOpenKeyModal={() => setKeyModalOpen(true)}
            />
          }
        />
        <Route
          path="/calculators"
          element={<LabCalculatorsPage />}
        />
        <Route
          path="/chat"
          element={
            <SpecialtyPage
              mode="chat"
              build={build}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              selectedModel={selectedModel}
              onSelectModel={setSelectedModel}
              models={availableModels}
              isGenerating={isGenerating}
              onGenerateBuild={handleGenerateBuild}
              onOpenKeyModal={() => setKeyModalOpen(true)}
            />
          }
        />
        <Route
          path="/components"
          element={<ComponentsCatalogPage onLoadPromptIntoStudio={handleLoadPromptIntoStudio} />}
        />
        <Route
          path="/components/:slug"
          element={<ComponentDetailPage onLoadPromptIntoStudio={handleLoadPromptIntoStudio} />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <SiteFooter />

      <NvidiaKeyModal
        open={keyModalOpen}
        onClose={() => setKeyModalOpen(false)}
        selectedModel={selectedModel}
        onSelectModel={setSelectedModel}
        onStatusUpdated={(k, live, liveModels, recModel) => {
          setHasKey(k);
          setLiveConnected(live);
          if (liveModels?.length) setAvailableModels(liveModels);
          if (recModel) setSelectedModel(recModel);
        }}
      />

      <SavedProjectsModal
        open={projectsModalOpen}
        onClose={() => setProjectsModalOpen(false)}
        currentBuild={build}
        selectedModel={selectedModel}
        onLoadBuild={(loaded) => {
          setBuild(loaded);
          setPrompt(loaded.blueprint.prompt);
        }}
      />
    </BrowserRouter>
  );
}
