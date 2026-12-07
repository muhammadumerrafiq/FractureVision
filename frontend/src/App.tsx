import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { OverviewPage } from './components/OverviewPage';
import { XRayAnalysisPage } from './components/XRayAnalysisPage';
import { HistoryPage } from './components/HistoryPage';
import { ModelInfoPage } from './components/ModelInfoPage';
import { AboutPage } from './components/AboutPage';
import { ABMPage } from './components/abm/ABMPage';
import { SimulationPage } from './components/simulation/SimulationPage';
import { AppLoadingScreen } from './components/AppLoadingScreen';
import type { 
  ActiveTab, 
  HealthStatus, 
  ModelInfo, 
  AnalyzeResponse, 
  AnalysisHistoryRecord,
  ThemeMode,
} from './types';
import { getHealth, getModelInfo } from './services/api';

const THEME_STORAGE_KEY = 'fracturevision-theme';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [appInitializing, setAppInitializing] = useState<boolean>(true);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch (error) {
      console.warn('Unable to read the saved theme preference.', error);
      return 'light';
    }
  });

  // Server state
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);

  // Active inference thresholds (editable by user)
  const [activeConfidence, setActiveConfidence] = useState<number>(0.23);
  const [activeIoU, setActiveIoU] = useState<number>(0.60);

  // Session-only history
  const [history, setHistory] = useState<AnalysisHistoryRecord[]>([]);

  // Current active result to show in analysis tab (when opened from history or fresh)
  const [activeResult, setActiveResult] = useState<AnalyzeResponse | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (error) {
      console.warn('Unable to save the theme preference.', error);
    }
  }, [theme]);

  // Fetch initial health & model info
  useEffect(() => {
    let mounted = true;

    async function loadData() {
      try {
        const h = await getHealth();
        if (mounted) setHealth(h);
      } catch (err) {
        console.error("Health check error:", err);
      }

      try {
        const mi = await getModelInfo();
        if (mounted) {
          setModelInfo(mi);
          setActiveConfidence(mi.default_conf);
          setActiveIoU(mi.default_iou);
        }
      } catch (err) {
        console.error("Model info fetch error:", err);
      } finally {
        setTimeout(() => {
          if (mounted) setAppInitializing(false);
        }, 600);
      }
    }

    loadData();

    // Periodic health check every 15s
    const timer = setInterval(() => {
      getHealth().then((h) => mounted && setHealth(h)).catch(() => {});
    }, 15000);

    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  const handleAnalysisSuccess = (res: AnalyzeResponse, filename: string) => {
    setActiveResult(res);
    const newRecord: AnalysisHistoryRecord = {
      id: `hist_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      filename,
      region: res.region,
      detection_count: res.detection_count,
      highest_confidence: res.highest_confidence,
      inference_time: res.inference_time,
      status: res.status,
      result: res,
    };
    setHistory((prev) => [newRecord, ...prev]);
  };

  const handleSelectHistoryRecord = (record: AnalysisHistoryRecord) => {
    setActiveResult(record.result);
    setActiveTab('analysis');
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const handleUpdateThresholds = (conf: number, iou: number) => {
    setActiveConfidence(conf);
    setActiveIoU(iou);
  };

  if (appInitializing) {
    return <AppLoadingScreen message="Initializing Orthopedic Medical Imaging & Simulation Platform..." />;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F5F7F4] text-[#202923] font-sans">
      {/* Collapsible Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
        }}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        health={health}
      />

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        <Header
          activeTab={activeTab}
          onNavigateToAnalysis={() => setActiveTab('analysis')}
          health={health}
          modelInfo={modelInfo}
          theme={theme}
          onToggleTheme={() => setTheme((current) => current === 'light' ? 'dark' : 'light')}
        />

        {/* Scrollable View Container */}
        <main className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-5 lg:p-6 bg-[#F5F7F4]">
          {activeTab === 'overview' && (
            <OverviewPage
              modelInfo={modelInfo}
              onStartAnalysis={() => setActiveTab('analysis')}
            />
          )}

          {activeTab === 'analysis' && (
            <XRayAnalysisPage
              onAnalysisSuccess={handleAnalysisSuccess}
              activeConfidence={activeConfidence}
              activeIoU={activeIoU}
              onUpdateThresholds={handleUpdateThresholds}
              initialResult={activeResult}
              onNavigateToABM={() => setActiveTab('abm')}
              onNavigateToSimulation={() => setActiveTab('simulation')}
            />
          )}

          {activeTab === 'abm' && <ABMPage cvResult={activeResult} />}
          {activeTab === 'simulation' && <SimulationPage />}

          {activeTab === 'history' && (
            <HistoryPage
              history={history}
              onSelectRecord={handleSelectHistoryRecord}
              onClearHistory={handleClearHistory}
            />
          )}

          {activeTab === 'model-info' && (
            <ModelInfoPage
              modelInfo={modelInfo}
              activeConfidence={activeConfidence}
              activeIoU={activeIoU}
              onUpdateThresholds={handleUpdateThresholds}
            />
          )}

          {activeTab === 'about' && <AboutPage />}
        </main>
      </div>
    </div>
  );
};

export default App;
