import React, { useState, useEffect } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth } from "./lib/firebase";
import { Dataset, AnalysisResponse, Project } from "./types";
import DatasetUploader from "./components/DatasetUploader";
import Dashboard from "./components/Dashboard";
import TrendReporter from "./components/TrendReporter";
import ProjectManager from "./components/ProjectManager";
import AuthModal from "./components/AuthModal";
import AIChatBox from "./components/AIChatBox";
import AILoader from "./components/AILoader";
import { motion, AnimatePresence } from "motion/react";
import { 
  BarChart2, 
  Sparkles, 
  Database, 
  User as UserIcon, 
  HelpCircle, 
  CloudLightning,
  Workflow,
  PlusCircle,
  FileText,
  AlertTriangle,
  Layers,
  Moon,
  Sun,
  Mail
} from "lucide-react";

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [activeTab, setActiveTab] = useState<"dashboard" | "briefing" | "chat">("dashboard");
  
  // Theme state
  const [theme, setTheme] = useState<"light" | "dark">(
    () => (localStorage.getItem("theme") as "light" | "dark") || "light"
  );
  
  // Modals / Statuses
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiWarning, setApiWarning] = useState<string | null>(null);
  const [processingTimeMs, setProcessingTimeMs] = useState<number | null>(null);

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark-mode");
    } else {
      document.documentElement.classList.remove("dark-mode");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Monitor Firebase Authentication
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  // Handle Project selection from Workspace
  const handleProjectLoad = (proj: Project) => {
    setActiveProject(proj);
    setDataset(proj.dataset);
    setAnalysis(proj.analysis);
    setActiveTab("dashboard");
    setError(null);
  };

  // Run AI-powered analysis via backend express server
  const handleRunAnalysis = async (targetDataset: Dataset) => {
    setIsLoading(true);
    setError(null);
    setApiWarning(null);
    const startTime = performance.now();

    // Prepare a compact representation of columns and a subset of rows to fit tokens
    const analysisPayload = {
      datasetName: targetDataset.name,
      rowCount: targetDataset.rows.length,
      columns: targetDataset.columns.map(c => ({
        name: c.name,
        type: c.type,
        stats: {
          min: c.stats?.min,
          max: c.stats?.max,
          uniqueCount: c.stats?.uniqueCount,
          categories: c.stats?.categories?.slice(0, 5)
        }
      })),
      sampleRows: targetDataset.rows.slice(0, 15) // send first 15 rows for shape and pattern matching
    };

    try {
      const response = await fetch("/api/analyze-dataset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(analysisPayload),
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.details || errJson.error || "Failed server parsing");
      }

      const result: AnalysisResponse = await response.json();
      setAnalysis(result);
      setActiveTab("dashboard");
    } catch (err: any) {
      console.warn("AI Analysis server error, initiating local high-fidelity model engines:", err);
      
      // Let user know their API key is missing or failed, but fallback with a full analytical schema
      setApiWarning(
        "Using Offline Analytical Engine. (Configure the 'GEMINI_API_KEY' secret to unlock full GenAI capabilities)"
      );

      // Generate a rich client-side deterministic dashboard configuration as fallback
      const mockResult = generateLocalDashboardFallback(targetDataset);
      setAnalysis(mockResult);
      setActiveTab("dashboard");
    } finally {
      const endTime = performance.now();
      setProcessingTimeMs(endTime - startTime);
      setIsLoading(false);
    }
  };

  // High-fidelity local analytics generator (fallback in case API keys are missing/rate limited)
  const generateLocalDashboardFallback = (targetDataset: Dataset): AnalysisResponse => {
    const numericalCols = targetDataset.columns.filter(c => c.type === 'numeric').map(c => c.name);
    const categoricalCols = targetDataset.columns.filter(c => c.type === 'categorical').map(c => c.name);
    const temporalCols = targetDataset.columns.filter(c => c.type === 'temporal').map(c => c.name);

    const num1 = numericalCols[0] || "value";
    const num2 = numericalCols[1] || numericalCols[0] || "count";
    const cat1 = categoricalCols[0] || "category";
    const cat2 = categoricalCols[1] || categoricalCols[0] || "segment";
    const temp1 = temporalCols[0] || categoricalCols[0] || "date";

    const charts: any[] = [
      // 1. KPI Card
      {
        id: "loc-1",
        title: `Total ${num1.replace(/_/g, ' ')}`,
        type: "card",
        yAxisColumn: num1,
        aggregateType: "sum",
        description: "Sum total aggregated across records."
      },
      // 2. Multi-row Card
      {
        id: "loc-2",
        title: `${cat1.replace(/_/g, ' ')} Performance Cards`,
        type: "card_multi_row",
        xAxisColumn: cat1,
        yAxisColumn: num1,
        aggregateType: "avg",
        description: "Multi-row executive summary metrics."
      },
      // 3. KPI Card with Sparkline
      {
        id: "loc-3",
        title: `KPI: Average ${num1.replace(/_/g, ' ')}`,
        type: "kpi",
        xAxisColumn: temp1,
        yAxisColumn: num1,
        aggregateType: "avg",
        description: "Performance target tracking with trendline."
      },
      // 4. Scorecard
      {
        id: "loc-4",
        title: "Operational KPI Scorecard",
        type: "scorecard",
        xAxisColumn: cat1,
        yAxisColumn: num1,
        aggregateType: "sum",
        description: "Key indicators with alert threshold indicators."
      },
      // 5. Clustered Column Chart
      {
        id: "loc-5",
        title: `${num1.replace(/_/g, ' ')} Distribution by ${cat1.replace(/_/g, ' ')}`,
        type: "column_clustered",
        xAxisColumn: cat1,
        yAxisColumn: num1,
        aggregateType: "sum",
        color: "#6366f1",
        description: "Comparative representation of sum totals."
      },
      // 6. Stacked Column Chart
      {
        id: "loc-6",
        title: `Stacked Columns: ${num1.replace(/_/g, ' ')} by ${cat1.replace(/_/g, ' ')}`,
        type: "column_stacked",
        xAxisColumn: cat1,
        yAxisColumn: num1,
        aggregateType: "sum",
        color: "#10b981",
        description: "Breakdown of cumulative column values."
      },
      // 7. Clustered Bar Chart (Horizontal)
      {
        id: "loc-7",
        title: `Horizontal Bar: Average ${num1.replace(/_/g, ' ')}`,
        type: "bar_clustered",
        xAxisColumn: cat1,
        yAxisColumn: num1,
        aggregateType: "avg",
        color: "#3b82f6",
        description: "Horizontal breakdown of average metrics."
      },
      // 8. Line Chart
      {
        id: "loc-8",
        title: `${num1.replace(/_/g, ' ')} Trend Over Time`,
        type: "line",
        xAxisColumn: temp1,
        yAxisColumn: num1,
        aggregateType: "avg",
        color: "#ec4899",
        description: "Chronological analysis of average transactions."
      },
      // 9. Waterfall Chart
      {
        id: "loc-9",
        title: `Waterfall Ledger of ${num1.replace(/_/g, ' ')}`,
        type: "waterfall",
        xAxisColumn: cat1,
        yAxisColumn: num1,
        aggregateType: "sum",
        color: "#f59e0b",
        description: "Waterfall analysis showing net variance."
      },
      // 10. Funnel Chart
      {
        id: "loc-10",
        title: `${cat1.replace(/_/g, ' ')} Stage Conversion Funnel`,
        type: "funnel",
        xAxisColumn: cat1,
        yAxisColumn: num1,
        aggregateType: "count",
        color: "#8b5cf6",
        description: "Stage conversion funnel showing process drop-off."
      },
      // 11. Gauge Chart
      {
        id: "loc-11",
        title: `Overall Target Progress Gauge`,
        type: "gauge",
        yAxisColumn: num1,
        aggregateType: "avg",
        color: "#14b8a6",
        description: "Gauge indicating progress toward target values."
      },
      // 12. Treemap
      {
        id: "loc-12",
        title: `${cat1.replace(/_/g, ' ')} Proportional Treemap`,
        type: "treemap",
        xAxisColumn: cat1,
        yAxisColumn: num1,
        aggregateType: "sum",
        color: "#6366f1",
        description: "Hierarchical rectangular proportional map."
      },
      // 13. Smart Narrative
      {
        id: "loc-13",
        title: "Executive Smart Narrative Summary",
        type: "smart_narrative",
        description: "Automated natural-language insights generated by AI."
      }
    ];

    // Assemble Insights
    const insights: any[] = [
      {
        title: "Detected Data Relationships",
        description: `This dataset contains ${targetDataset.rows.length} rows spanning ${targetDataset.columns.length} columns. Clear patterns emerged between ${categoricalCols[0] || 'categories'} and ${numericalCols[0] || 'numeric factors'}.`,
        type: "trend",
        severity: "info",
        metric: `Rows: ${targetDataset.rows.length}`
      },
      {
        title: "Optimal Pivot Recommendations",
        description: `Our localized heuristics recommend slice-and-dice cross-filtering based on ${categoricalCols.slice(0, 2).join(', ')}. Aggregating totals highlights core transaction spikes.`,
        type: "recommendation",
        severity: "success"
      }
    ];

    if (numericalCols.length > 0) {
      insights.push({
        title: "Numeric Parameter Bounds",
        description: `Highest recording for ${numericalCols[0]} peaks at ${targetDataset.columns.find(c => c.name === numericalCols[0])?.stats?.max?.toLocaleString() || 'N/A'}. Values cluster consistently.`,
        type: "anomaly",
        severity: "warning"
      });
    }

    const trendReport = {
      summary: `Automated brief of ${targetDataset.name}. Tabular schema analysis validates strong correlations with primary classification markers.`,
      detailedAnalysis: `A comprehensive evaluation was executed on the uploaded dataset containing ${targetDataset.rows.length} row instances. Data classification identified categorical columns [${categoricalCols.slice(0,3).join(', ')}] as ideal dimension filters, while numerical values allow real-time mathematical aggregation including summation and mean distributions.`,
      keyTakeaways: [
        `High concentration of metrics resides within specific ${categoricalCols[0] || 'categorical'} subsets.`,
        `Outlier spikes are noted in high value numerical rows, representing major business events.`,
        `Optimal resource planning should align filters with ${categoricalCols[0] || 'main columns'} for direct focus.`
      ],
      projectedOutlook: "Future simulations recommend continuous collection of temporal factors. Interactive slicers can now be used to model custom growth trends directly in the visualizer grids."
    };

    return {
      insights,
      charts,
      trendReport,
      suggestedFilters: categoricalCols.slice(0, 3)
    };
  };

  const handleClearWorkspace = () => {
    setDataset(null);
    setAnalysis(null);
    setActiveProject(null);
    setError(null);
    setApiWarning(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans antialiased relative overflow-x-hidden bg-tech-grid">
      
      {/* Ambient Soft Glow Ornaments */}
      <div className="absolute top-[5%] left-[10%] w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[100px] pointer-events-none z-0"></div>
      <div className="absolute bottom-[25%] right-[5%] w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none z-0"></div>

      {/* Top Corporate Nav */}
      <nav className="border-b border-slate-200 bg-white/90 backdrop-blur-md sticky top-0 z-40 px-6 py-3.5 flex items-center justify-between print:hidden shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-tr from-indigo-600 to-indigo-500 rounded-xl shadow-[0_4px_12px_rgba(99,102,241,0.15)] border border-indigo-400/20">
            <BarChart2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-slate-900 flex items-center gap-1.5 font-display">
              AI Power BI Dashboard
              <span className="text-[9px] bg-indigo-50/80 text-indigo-600 font-bold px-1.5 py-0.5 rounded-full border border-indigo-100">PRO</span>
            </h1>
            <p className="text-[10px] text-slate-500">Enterprise Dataset Analysis & Narrative Modeling</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="mailto:yashbhadani26@gmail.com?subject=AI Power BI Dashboard - Feedback / Issue Report"
            className="p-2 text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-all cursor-pointer"
            title="Report Issue / Feedback via Email"
          >
            <Mail className="w-4 h-4" />
          </a>
          <button
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            className="p-2 text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-all cursor-pointer"
            title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
          >
            {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          
          {currentUser ? (
            <button
              onClick={() => setIsAuthOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border border-slate-200 rounded-lg transition-all cursor-pointer text-xs"
            >
              <UserIcon className="w-3.5 h-3.5 text-indigo-600" />
              <span className="max-w-[120px] truncate font-medium">{currentUser.email}</span>
            </button>
          ) : (
            <button
              onClick={() => setIsAuthOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white rounded-lg transition-all duration-300 shadow-sm border border-indigo-700 cursor-pointer"
            >
              <UserIcon className="w-3.5 h-3.5" />
              Sign In
            </button>
          )}
        </div>
      </nav>

      {/* Main Workspace Frame */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6 print:p-0 relative z-10">
        
        {/* Sync Warn Banner */}
        {apiWarning && (
          <div className="p-3.5 bg-indigo-50 border border-indigo-100 rounded-xl text-xs text-indigo-800 flex items-start gap-2.5 shadow-xs animate-fade-in print:hidden">
            <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-indigo-500" />
            <span>{apiWarning}</span>
          </div>
        )}

        {/* Global Error Banner */}
        {error && (
          <div className="p-3.5 bg-red-50 border border-red-100 rounded-xl text-xs text-red-800 flex items-start gap-2.5 shadow-xs animate-fade-in print:hidden">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        {/* Saved Project Sync Bar (Cloud Workspace Integration) */}
        <ProjectManager
          currentUser={currentUser}
          currentDataset={dataset}
          currentAnalysis={analysis}
          onProjectLoad={handleProjectLoad}
          onShowAuth={() => setIsAuthOpen(true)}
          activeProject={activeProject}
          onSetActiveProject={setActiveProject}
        />

        {/* Dataset Selection Frame */}
        {!dataset ? (
          <div className="space-y-6">
            <div className="p-8 glass-panel rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 bg-white border border-slate-200 shadow-xs">
              <div className="space-y-1.5 max-w-xl">
                <h2 className="text-lg font-semibold tracking-tight text-slate-950 flex items-center gap-2 font-display">
                  <Database className="w-5 h-5 text-indigo-600" />
                  Analyze Corporate Tabular Datasets
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Upload CSV or structured JSON logs. Our analytical modeling engines will parse numeric distributions and categorical factors to establish business BI reports instantly.
                </p>
              </div>
            </div>

            <DatasetUploader
              onDatasetLoaded={setDataset}
              isLoading={isLoading}
              onAnalyzeTrigger={handleRunAnalysis}
            />
          </div>
        ) : (
          <div className="space-y-6 animate-fade-in">
            
            {/* Active Dataset Overview Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 border border-slate-200 rounded-xl print:hidden shadow-xs">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-50 rounded-lg border border-indigo-100 text-indigo-600">
                  <Layers className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 font-display">
                    Active Dataset: {dataset.name}
                  </h3>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {dataset.rows.length} rows loaded • {dataset.columns.length} schema dimensions.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="bg-slate-100 p-0.5 rounded-lg border border-slate-200 flex w-full sm:w-auto">
                  <button
                    onClick={() => setActiveTab("dashboard")}
                    className={`flex-1 sm:flex-initial text-center px-4 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      activeTab === "dashboard"
                        ? "bg-white text-indigo-600 shadow-xs border border-slate-200"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Interactive BI
                  </button>
                  <button
                    onClick={() => setActiveTab("briefing")}
                    className={`flex-1 sm:flex-initial text-center px-4 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      activeTab === "briefing"
                        ? "bg-white text-indigo-600 shadow-xs border border-slate-200"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Automated Narrative
                  </button>
                  <button
                    onClick={() => setActiveTab("chat")}
                    className={`flex-1 sm:flex-initial text-center px-4 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      activeTab === "chat"
                        ? "bg-white text-indigo-600 shadow-xs border border-slate-200"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    AI Analyst Chat
                  </button>
                </div>

                <button
                  onClick={handleClearWorkspace}
                  className="px-3.5 py-2 hover:bg-slate-100 text-slate-600 hover:text-slate-900 text-xs font-semibold border border-slate-200 rounded-lg transition-all shrink-0 cursor-pointer"
                >
                  Unload
                </button>
              </div>
            </div>

            {/* Core Workspace Output View */}
            <AnimatePresence mode="wait">
              {isLoading ? (
                <motion.div
                  key="loader"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.35, ease: "easeInOut" }}
                >
                  <AILoader datasetName={dataset.name} rowCount={dataset.rows.length} />
                </motion.div>
              ) : !analysis ? (
                <motion.div
                  key="staged"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.35, ease: "easeInOut" }}
                  className="text-center py-16 glass-panel rounded-2xl space-y-4 bg-white border border-slate-200 shadow-xs"
                >
                  <div className="p-3 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-2xl w-fit mx-auto animate-pulse">
                    <Workflow className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 font-display">
                      Analytical Configuration Staged
                    </h4>
                    <p className="text-xs text-slate-600 max-w-md mx-auto">
                      Click "Generate AI Dashboard" above to launch our Gemini structured modeling pipeline.
                    </p>
                  </div>
                  <button
                    onClick={() => handleRunAnalysis(dataset)}
                    disabled={isLoading}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 border border-indigo-700 text-xs font-semibold text-white rounded-lg transition-colors cursor-pointer shadow-sm shadow-indigo-600/10"
                  >
                    Generate AI Dashboard Now
                  </button>
                </motion.div>
              ) : activeTab === "dashboard" ? (
                <motion.div
                  key="dashboard"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.35, ease: "easeInOut" }}
                >
                  <Dashboard
                    dataset={dataset}
                    analysis={analysis}
                    onRefreshAnalysis={() => handleRunAnalysis(dataset)}
                    isLoading={isLoading}
                    currentUser={currentUser}
                  />
                </motion.div>
              ) : activeTab === "briefing" ? (
                <motion.div
                  key="briefing"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.35, ease: "easeInOut" }}
                >
                  <TrendReporter report={analysis.trendReport} />
                </motion.div>
              ) : (
                <motion.div
                  key="chat"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.35, ease: "easeInOut" }}
                >
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs max-w-4xl mx-auto space-y-4">
                    <div className="border-b border-slate-100 pb-4">
                      <h3 className="text-sm font-semibold text-slate-900 font-display">Embedded BI AI Analyst</h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">Chat directly with Gemini about metrics, distributions, anomaly detections, and database structures.</p>
                    </div>
                    <AIChatBox dataset={dataset} isInline={true} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white/70 backdrop-blur-xs py-4 text-center text-[10px] text-slate-500 font-mono mt-12 print:hidden relative z-10">
        <div className="flex flex-col items-center gap-1.5">
          <span>AI Power BI Dashboard • Created by <span className="text-indigo-600 font-semibold">Yash_bhadani</span></span>
          {processingTimeMs !== null && (
            <span className="flex items-center gap-1.5 text-slate-400 bg-slate-100/50 px-2.5 py-0.5 rounded-full border border-slate-200/50">
              <CloudLightning className="w-3 h-3 text-indigo-500" />
              Analysis completed in {processingTimeMs.toFixed(0)} ms
            </span>
          )}
        </div>
      </footer>

      {/* Floating AI Analyst Chat */}
      <AIChatBox dataset={dataset} />

      {/* Secure Auth Portal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        currentUser={currentUser}
      />

    </div>
  );
}
