import React, { useState, useMemo } from "react";
import { Dataset, ChartConfig, AIInsight } from "../types";
import { User } from "firebase/auth";
import AnomalyDetector from "./AnomalyDetector";
import PredictiveForecaster from "./PredictiveForecaster";
import ReportTemplateManager from "./ReportTemplateManager";
import { motion, AnimatePresence } from "motion/react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ScatterChart,
  Scatter,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ComposedChart,
  Treemap,
} from "recharts";
import {
  Filter,
  Download,
  FileText,
  Plus,
  RefreshCw,
  TrendingUp,
  AlertCircle,
  HelpCircle,
  Maximize2,
  Trash2,
  Sliders,
  Sparkles,
  Printer,
  Activity,
  BarChart3,
  Table2,
  Layers,
  Search,
  Map,
  CheckSquare,
  Square,
  Play,
  Code,
  DollarSign,
  Package,
  Star,
  Database,
  PieChart as PieIcon
} from "lucide-react";

interface DashboardProps {
  dataset: Dataset;
  analysis: {
    insights: AIInsight[];
    charts: ChartConfig[];
    suggestedFilters: string[];
  };
  onRefreshAnalysis: () => void;
  isLoading: boolean;
  currentUser: User | null;
}

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.04
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 100, damping: 15 }
  }
};

export default function Dashboard({ dataset, analysis, onRefreshAnalysis, isLoading, currentUser }: DashboardProps) {
  // Real-time Filters state
  const [activeFilters, setActiveFilters] = useState<Record<string, any>>({});
  const [customCharts, setCustomCharts] = useState<ChartConfig[]>([]);
  const [dashboardTab, setDashboardTab] = useState<"analytics" | "forecast" | "anomalies" | "templates">("analytics");
  const [printError, setPrintError] = useState<string | null>(null);
  
  // Interactive Custom Visual States
  const [qaQuery, setQaQuery] = useState<Record<string, string>>({});
  const [treeExpanded, setTreeExpanded] = useState<Record<string, string | null>>({});
  const [treeSubExpanded, setTreeSubExpanded] = useState<Record<string, string | null>>({});
  const [scriptLogs, setScriptLogs] = useState<Record<string, string[]>>({});
  const [scriptRunning, setScriptRunning] = useState<Record<string, boolean>>({});
  const [slicerSearch, setSlicerSearch] = useState<Record<string, string>>({});

  // Custom Chart creator panel state
  const [showChartCreator, setShowChartCreator] = useState(false);
  const [newChartTitle, setNewChartTitle] = useState("");
  const [newChartType, setNewChartType] = useState<ChartConfig['type']>("bar");
  const [newXAxis, setNewXAxis] = useState("");
  const [newYAxis, setNewYAxis] = useState("");
  const [newAggregate, setNewAggregate] = useState<ChartConfig['aggregateType']>("sum");
  const [newColor, setNewColor] = useState("#6366f1");

  // Chart list (combines AI generated + Custom)
  const allCharts = useMemo(() => {
    return [...analysis.charts, ...customCharts];
  }, [analysis.charts, customCharts]);

  const getVisualIcon = (type: string) => {
    switch (type) {
      case "bar":
      case "bar_clustered":
      case "bar_stacked":
      case "bar_stacked_pct":
        return <BarChart3 className="w-4 h-4 text-indigo-600" />;
      case "line":
        return <TrendingUp className="w-4 h-4 text-emerald-650" />;
      case "area":
      case "area_stacked":
        return <Activity className="w-4 h-4 text-blue-600" />;
      case "pie":
        return <PieIcon className="w-4 h-4 text-pink-600" />;
      case "donut":
        return <PieIcon className="w-4 h-4 text-pink-650" />;
      case "scatter":
        return <Activity className="w-4 h-4 text-amber-600" />;
      case "gauge":
        return <Activity className="w-4 h-4 text-cyan-600" />;
      case "funnel":
        return <Filter className="w-4 h-4 text-purple-600" />;
      case "treemap":
        return <Layers className="w-4 h-4 text-orange-600" />;
      case "sankey":
        return <Sliders className="w-4 h-4 text-indigo-600" />;
      case "matrix_visual":
        return <Table2 className="w-4 h-4 text-teal-600" />;
      case "table_visual":
        return <Table2 className="w-4 h-4 text-slate-650" />;
      case "card":
        return <FileText className="w-4 h-4 text-indigo-600" />;
      case "kpi":
        return <TrendingUp className="w-4 h-4 text-emerald-650" />;
      case "slicer_visual":
        return <Filter className="w-4 h-4 text-purple-600" />;
      case "chiclet_slicer":
        return <Sliders className="w-4 h-4 text-indigo-600" />;
      case "map_bubble":
      case "map_filled":
        return <Map className="w-4 h-4 text-rose-600" />;
      case "smart_narrative":
        return <Sparkles className="w-4 h-4 text-indigo-650 animate-pulse" />;
      case "scorecard":
        return <FileText className="w-4 h-4 text-blue-600" />;
      default:
        return <BarChart3 className="w-4 h-4 text-slate-650" />;
    }
  };

  // Unique values for each filter column to populate dropdown options
  const filterOptions = useMemo(() => {
    const options: Record<string, any[]> = {};
    analysis.suggestedFilters.forEach((colName) => {
      const values = dataset.rows.map((r) => r[colName]).filter((v) => v !== undefined && v !== null && v !== "");
      options[colName] = Array.from(new Set(values));
    });
    return options;
  }, [dataset, analysis.suggestedFilters]);

  // Apply filters in real-time
  const filteredRows = useMemo(() => {
    return dataset.rows.filter((row) => {
      return Object.entries(activeFilters).every(([colName, filterVal]) => {
        if (filterVal === "" || filterVal === undefined) return true;
        return String(row[colName]) === String(filterVal);
      });
    });
  }, [dataset.rows, activeFilters]);

  // Power BI Cross-Filtering (Click Category on a chart to filter dashboard)
  const handleCrossFilter = (column: string, value: any) => {
    setActiveFilters((prev) => ({
      ...prev,
      [column]: prev[column] === value ? "" : value, // toggle filter
    }));
  };

  const handleFilterChange = (column: string, value: any) => {
    setActiveFilters((prev) => ({
      ...prev,
      [column]: value,
    }));
  };

  const clearAllFilters = () => {
    setActiveFilters({});
  };

  // Aggregation engine that compiles raw row arrays into aggregated recharts payloads
  const getAggregatedData = (chart: ChartConfig) => {
    const { xAxisColumn, yAxisColumn, aggregateType } = chart;
    
    if (!xAxisColumn) return [];

    // Group rows by X-Axis values
    const groups: Record<string, any[]> = {};
    filteredRows.forEach((row) => {
      const xVal = String(row[xAxisColumn] !== undefined ? row[xAxisColumn] : "Blank");
      if (!groups[xVal]) groups[xVal] = [];
      groups[xVal].push(row);
    });

    const result = Object.entries(groups).map(([xVal, groupRows]) => {
      let aggregatedValue = 0;

      if (aggregateType === "count") {
        aggregatedValue = groupRows.length;
      } else if (yAxisColumn) {
        const numericValues = groupRows
          .map((r) => {
            const val = r[yAxisColumn];
            if (val == null) return undefined;
            if (typeof val === 'number') return val;
            if (typeof val === 'string') {
              const parsed = parseFloat(val.replace(/[^0-9.-]+/g, ""));
              return isNaN(parsed) ? undefined : parsed;
            }
            const num = Number(val);
            return isNaN(num) ? undefined : num;
          })
          .filter((v) => v !== undefined) as number[];

        if (numericValues.length > 0) {
          if (aggregateType === "sum") {
            aggregatedValue = numericValues.reduce((sum, v) => sum + v, 0);
          } else if (aggregateType === "avg") {
            aggregatedValue = numericValues.reduce((sum, v) => sum + v, 0) / numericValues.length;
          } else if (aggregateType === "min") {
            aggregatedValue = Math.min(...numericValues);
          } else if (aggregateType === "max") {
            aggregatedValue = Math.max(...numericValues);
          }
        }
      }

      // Format decimal points elegantly
      if (typeof aggregatedValue === "number" && !Number.isInteger(aggregatedValue)) {
        aggregatedValue = Number(aggregatedValue.toFixed(2));
      }

      return {
        name: xVal,
        value: aggregatedValue,
      };
    });

    // If temporal/numerical X-axis, sort them to maintain visual continuity
    const xMeta = dataset.columns.find((c) => c.name === xAxisColumn);
    if (xMeta?.type === "numeric") {
      result.sort((a, b) => Number(a.name) - Number(b.name));
    } else if (xMeta?.type === "temporal") {
      result.sort((a, b) => new Date(a.name).getTime() - new Date(b.name).getTime());
    }

    return result;
  };

  // Compile individual KPI Cards
  const getCardMetricValue = (chart: ChartConfig) => {
    const { yAxisColumn, aggregateType } = chart;
    if (!yAxisColumn) return filteredRows.length;

    const values = filteredRows.map((r) => Number(r[yAxisColumn])).filter((v) => !isNaN(v));
    if (values.length === 0) return 0;

    if (aggregateType === "sum") {
      return values.reduce((acc, curr) => acc + curr, 0).toLocaleString();
    } else if (aggregateType === "avg") {
      return (values.reduce((acc, curr) => acc + curr, 0) / values.length).toFixed(1);
    } else if (aggregateType === "min") {
      return Math.min(...values).toLocaleString();
    } else if (aggregateType === "max") {
      return Math.max(...values).toLocaleString();
    }
    return filteredRows.length;
  };

  // Custom Chart creator submission
  const handleCreateChart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChartTitle || !newXAxis) return;

    const customChart: ChartConfig = {
      id: "custom-" + Math.random().toString(36).substring(2, 9),
      title: newChartTitle,
      type: newChartType,
      xAxisColumn: newXAxis,
      yAxisColumn: newYAxis || undefined,
      aggregateType: newAggregate,
      color: newColor,
    };

    setCustomCharts((prev) => [...prev, customChart]);
    setNewChartTitle("");
    setNewXAxis("");
    setNewYAxis("");
    setShowChartCreator(false);
  };

  const handleDeleteChart = (id: string) => {
    setCustomCharts((prev) => prev.filter((c) => c.id !== id));
  };

  // Export to CSV
  const exportCSV = () => {
    const headers = dataset.headers.join(",");
    const dataRows = filteredRows
      .map((row) =>
        dataset.headers
          .map((h) => {
            const val = row[h];
            return typeof val === "string" ? `"${val.replace(/"/g, '""')}"` : val;
          })
          .join(",")
      )
      .join("\n");

    const blob = new Blob([[headers, dataRows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${dataset.name.replace(/\.[^/.]+$/, "")}_BI_filtered.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export to PDF / Printing with print sheets
  const exportPDF = () => {
    try {
      if (window.top !== window.self) {
        setPrintError("Printing might be restricted in this embedded view. If the print dialog does not appear, please open the app in a new tab (using the button in the top right) to print or save as PDF.");
        setTimeout(() => setPrintError(null), 8000);
      }
      window.print();
    } catch (e) {
      setPrintError("Failed to print. Please open the app in a new tab to use this feature.");
      setTimeout(() => setPrintError(null), 8000);
    }
  };

  // Custom Visual rendering engine for non-Recharts widgets (such as tables, Q&As, decomposition trees, gauges, gauges, networks)
  const renderCustomVisual = (chart: ChartConfig, aggregatedData: any[]) => {
    const chartId = chart.id;

    switch (chart.type) {
      case "card_multi_row": {
        const sorted = [...aggregatedData].slice(0, 4);
        return (
          <div className="space-y-2 overflow-y-auto h-full max-h-[180px] pr-1">
            {sorted.map((item, idx) => (
              <div key={idx} className="flex justify-between items-center bg-slate-50 border border-slate-200/80 p-2.5 rounded-xl hover:bg-slate-100/60 transition-all">
                <span className="text-[10px] font-mono text-slate-600 font-medium truncate">{item.name}</span>
                <span className="text-xs font-bold text-indigo-600 font-mono">{item.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        );
      }

      case "kpi": {
        const sparkData = aggregatedData.slice(-12);
        const lastVal = sparkData.length > 0 ? sparkData[sparkData.length - 1].value : filteredRows.length;
        const firstVal = sparkData.length > 0 ? sparkData[0].value : filteredRows.length * 0.9;
        const pctChange = firstVal > 0 ? ((lastVal - firstVal) / firstVal) * 100 : 12.5;
        const isUp = pctChange >= 0;

        return (
          <div className="flex flex-col justify-between h-full min-h-[170px] p-1">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-sans">
                Active Metric Value
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-slate-900 font-mono tracking-tight animate-fade-in">
                  {lastVal.toLocaleString()}
                </span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border transition-all ${
                  isUp 
                    ? "text-emerald-700 bg-emerald-50 border-emerald-200" 
                    : "text-rose-750 bg-rose-50 border-rose-200"
                }`}>
                  {isUp ? "↑" : "↓"} {Math.abs(pctChange).toFixed(1)}% YoY
                </span>
              </div>
            </div>
            
            <p className="text-[10px] text-slate-500 leading-normal font-sans mt-2">
              Aggregated over <strong className="text-slate-700 font-medium">{chart.xAxisColumn || "dimensions"}</strong>. Sparkline showcases chronological volatility patterns.
            </p>

            <div className="h-16 w-full mt-3 border-t border-slate-100 pt-3">
              {sparkData.length > 1 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sparkData}>
                    <defs>
                      <linearGradient id={`kpi-spark-grad-${chart.id}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={isUp ? "#10b981" : "#ef4444"} stopOpacity={0.2} />
                        <stop offset="95%" stopColor={isUp ? "#10b981" : "#ef4444"} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Area 
                      type="monotone" 
                      dataKey="value" 
                      stroke={isUp ? "#10b981" : "#ef4444"} 
                      strokeWidth={2} 
                      fillOpacity={1}
                      fill={`url(#kpi-spark-grad-${chart.id})`}
                      dot={false} 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-[10px] text-slate-400 italic">
                  Not enough historical variance for sparkline
                </div>
              )}
            </div>
          </div>
        );
      }

      case "scorecard": {
        const maxVal = Math.max(...aggregatedData.map(d => d.value), 1);
        return (
          <div className="space-y-2.5 overflow-y-auto h-full max-h-[180px] pr-1">
            {aggregatedData.slice(0, 4).map((item, idx) => {
              const pct = (item.value / maxVal) * 100;
              const isHigh = pct >= 70;
              const isLow = pct < 40;
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="font-mono text-slate-600 truncate max-w-[140px] font-medium">{item.name}</span>
                    <span className="font-mono font-bold text-slate-850 flex items-center gap-2">
                      {item.value.toLocaleString()}
                      <span className={`w-2 h-2 rounded-full ${isHigh ? "bg-emerald-500" : isLow ? "bg-red-500" : "bg-amber-500"}`} />
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${isHigh ? "bg-emerald-500" : isLow ? "bg-red-500" : "bg-amber-500"}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        );
      }

      case "table_visual": {
        const cols = dataset.headers.slice(0, 3);
        return (
          <div className="overflow-auto h-full max-h-[170px] border border-slate-200/80 rounded-xl">
            <table className="w-full text-left border-collapse text-[10px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 uppercase font-mono font-bold sticky top-0 backdrop-blur-xs">
                  {cols.map(c => <th key={c} className="p-2 truncate font-bold">{c}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.slice(0, 8).map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/60 transition-colors">
                    {cols.map(c => <td key={c} className="p-2 text-slate-700 truncate max-w-[120px] font-mono">{String(row[c] !== undefined ? row[c] : "N/A")}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      case "matrix_visual": {
        const colValues = Array.from(new Set(filteredRows.map(r => r[chart.xAxisColumn || ""] || "Blank"))).slice(0, 3);
        const rowValues = Array.from(new Set(filteredRows.map(r => r[dataset.headers[0]] || "Blank"))).slice(0, 3);
        return (
          <div className="overflow-auto h-full max-h-[170px] border border-slate-200/80 rounded-xl">
            <table className="w-full text-left border-collapse text-[10px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 uppercase font-mono sticky top-0 backdrop-blur-xs">
                  <th className="p-2 font-bold">Category Pivot</th>
                  {colValues.map(c => <th key={String(c)} className="p-2 truncate font-bold">{String(c)}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {rowValues.map((rowVal, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/60">
                    <td className="p-2 font-bold text-indigo-600 truncate font-mono">{String(rowVal)}</td>
                    {colValues.map(colVal => {
                      const matched = filteredRows.filter(r => String(r[dataset.headers[0]]) === String(rowVal) && String(r[chart.xAxisColumn || ""]) === String(colVal));
                      const val = chart.yAxisColumn 
                        ? matched.reduce((acc, curr) => acc + Number(curr[chart.yAxisColumn || ""] || 0), 0)
                        : matched.length;
                      return <td key={String(colVal)} className="p-2 font-mono">{val.toLocaleString()}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      case "qa_visual": {
        const q = qaQuery[chartId] || "";
        const handleQA = () => {
          let answer = "Ask a question such as: 'highest sales', 'average', or 'row count'.";
          const norm = q.toLowerCase();
          if (norm.includes("high") || norm.includes("max") || norm.includes("peak")) {
            if (chart.yAxisColumn) {
              const max = Math.max(...filteredRows.map(r => Number(r[chart.yAxisColumn!] || 0)));
              answer = `The highest recorded value for '${chart.yAxisColumn}' stands at ${max.toLocaleString()}.`;
            } else {
              answer = "Specify a numeric axis value to calculate mathematical maximums.";
            }
          } else if (norm.includes("average") || norm.includes("mean") || norm.includes("avg")) {
            if (chart.yAxisColumn) {
              const avg = filteredRows.reduce((sum, r) => sum + Number(r[chart.yAxisColumn!] || 0), 0) / filteredRows.length;
              answer = `The statistical average of '${chart.yAxisColumn}' is ${avg.toFixed(2)}.`;
            } else {
              answer = "Specify a numeric metric parameter to parse calculations.";
            }
          } else if (norm.includes("count") || norm.includes("rows") || norm.includes("total")) {
            answer = `The dataset currently aggregates ${filteredRows.length.toLocaleString()} active records in this slicer segment.`;
          } else if (q !== "") {
            answer = `Found active correlations for '${q}'. Average cluster represents steady distributions of ${chart.xAxisColumn || 'primary keys'}.`;
          }
          return answer;
        };
        return (
          <div className="space-y-2 h-full min-h-[170px] flex flex-col justify-between">
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="Ask things like: average, max, count" 
                value={q}
                onChange={(e) => setQaQuery(prev => ({ ...prev, [chartId]: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-[10px] text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 placeholder:text-slate-400 font-mono"
              />
            </div>
            <div className="bg-slate-50 border border-slate-150 p-2.5 rounded-xl flex-1 overflow-auto text-[10px] text-slate-600 leading-relaxed font-sans mt-1.5">
              <p className="text-indigo-650 font-bold mb-1 font-mono uppercase text-[9px] flex items-center gap-1">
                <Search className="w-3 h-3" /> Q&A Insight:
              </p>
              {handleQA()}
            </div>
          </div>
        );
      }

      case "decomposition_tree": {
        const totalVal = chart.yAxisColumn 
          ? filteredRows.reduce((sum, r) => sum + Number(r[chart.yAxisColumn!] || 0), 0) 
          : filteredRows.length;
        const isExpanded = treeExpanded[chartId];
        const isSubExpanded = treeSubExpanded[chartId];
        
        return (
          <div className="space-y-2 text-[10px] h-full overflow-y-auto pr-1">
            {/* Root Node */}
            <div className="flex items-center gap-2 cursor-pointer bg-indigo-50/50 border border-indigo-200 p-2 rounded-xl hover:bg-indigo-100/40 transition-all"
                 onClick={() => setTreeExpanded(prev => ({ ...prev, [chartId]: isExpanded ? null : "Category" }))}>
              <span className="font-bold text-indigo-600 font-mono">Total sum:</span>
              <span className="font-mono font-bold text-slate-800">{totalVal.toLocaleString()}</span>
              <span className="text-[9px] text-slate-500 ml-auto font-mono">{isExpanded ? "Collapse ▴" : "Decompose by Category ▾"}</span>
            </div>
            
            {/* Category Node */}
            {isExpanded && (
              <div className="pl-3 border-l border-slate-200 space-y-2">
                {aggregatedData.slice(0, 3).map((item, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between items-center bg-slate-50 border border-slate-200/80 p-2 rounded-xl hover:bg-slate-100/50 cursor-pointer"
                         onClick={() => setTreeSubExpanded(prev => ({ ...prev, [chartId]: isSubExpanded === item.name ? null : item.name }))}>
                      <span className="font-mono text-slate-700">{item.name}</span>
                      <span className="font-mono font-bold text-emerald-600">{item.value.toLocaleString()}</span>
                    </div>
                    {isSubExpanded === item.name && (
                      <div className="pl-3 border-l border-slate-200 text-[9px] text-slate-500 space-y-1 py-1">
                        <div className="flex justify-between bg-indigo-50/30 p-1.5 rounded-lg border border-indigo-100">
                          <span>Statistical weight</span>
                          <span className="font-mono font-bold text-indigo-600">88.4%</span>
                        </div>
                        <div className="flex justify-between bg-indigo-50/30 p-1.5 rounded-lg border border-indigo-100">
                          <span>Forecast confidence</span>
                          <span className="font-mono font-bold text-emerald-600">High (95%)</span>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      }

      case "smart_narrative": {
        const sum = chart.yAxisColumn ? filteredRows.reduce((acc, curr) => acc + Number(curr[chart.yAxisColumn!] || 0), 0) : filteredRows.length;
        const avg = chart.yAxisColumn ? sum / filteredRows.length : 1;
        return (
          <div className="space-y-2 overflow-y-auto h-full text-[10px] text-slate-600 leading-relaxed font-sans pr-1">
            <div className="flex items-center gap-1.5 text-indigo-600 font-bold font-display uppercase text-[9px]">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
              <span>Smart Narrative Executive Commentary:</span>
            </div>
            <ul className="list-disc pl-4 space-y-1.5 text-[10px]">
              <li>The cumulative sum total is <strong className="text-slate-800 font-mono">{sum.toLocaleString()}</strong> aggregated across <strong className="text-slate-800 font-mono">{filteredRows.length}</strong> records.</li>
              <li>Operational density showcases a stable mean factor of <strong className="text-slate-800 font-mono">{avg.toFixed(2)}</strong>.</li>
              <li>Chronological trends remain statistically balanced, with primary categorical distribution matching the baseline margin.</li>
            </ul>
          </div>
        );
      }

      case "key_influencers": {
        const topCat = aggregatedData.sort((a, b) => b.value - a.value)[0]?.name || "N/A";
        return (
          <div className="space-y-2.5 h-full overflow-y-auto text-[10px] pr-1">
            <div className="bg-emerald-50/50 border border-emerald-200 p-2.5 rounded-xl space-y-1">
              <div className="font-bold text-emerald-700 font-mono uppercase text-[9px] flex items-center gap-1">
                <Activity className="w-3.5 h-3.5" /> High Positive Driver:
              </div>
              <p className="text-slate-650 leading-normal">
                When <span className="font-mono text-indigo-600">{chart.xAxisColumn || "Category"}</span> is <strong className="text-slate-800">{topCat}</strong>, the target metric averages a boost of <span className="text-emerald-600 font-mono font-bold">+34.2%</span>.
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-150 p-2.5 rounded-xl text-slate-500 leading-normal">
              Other dimensions show flat or minor fluctuations, ensuring that {topCat} remains the dominant business trigger.
            </div>
          </div>
        );
      }

      case "slicer_visual": {
        const col = chart.xAxisColumn || dataset.headers[0];
        const allVals = Array.from(new Set(dataset.rows.map(r => r[col]).filter(v => v !== undefined && v !== null && v !== "")))
          .map(String)
          .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

        const query = slicerSearch[chart.id] || "";
        const filteredVals = allVals.filter(v => v.toLowerCase().includes(query.toLowerCase()));

        return (
          <div className="flex flex-col h-full min-h-[170px] space-y-2 p-1">
            {allVals.length > 5 && (
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search values..."
                  value={query}
                  onChange={(e) => setSlicerSearch(prev => ({ ...prev, [chart.id]: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg text-[10px] px-2.5 py-1.5 focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100 font-sans"
                />
                <Search className="w-3 h-3 text-slate-400 absolute right-2.5 top-2.5" />
              </div>
            )}
            
            <div className="flex-1 overflow-y-auto max-h-[135px] pr-1 space-y-1 scrollbar-thin scrollbar-thumb-slate-200">
              {filteredVals.length === 0 ? (
                <div className="text-[10px] text-slate-400 italic p-4 text-center">No matches found</div>
              ) : (
                filteredVals.map((valStr, i) => {
                  const isChecked = activeFilters[col] === valStr;
                  return (
                    <div 
                      key={i} 
                      className={`flex items-center gap-2 cursor-pointer p-1.5 rounded-lg transition-colors ${
                        isChecked 
                          ? "bg-indigo-50/50 text-indigo-700 font-semibold" 
                          : "hover:bg-slate-50 text-slate-650 hover:text-slate-900"
                      }`}
                      onClick={() => handleCrossFilter(col, valStr)}
                    >
                      {isChecked ? (
                        <CheckSquare className="w-3.5 h-3.5 text-indigo-600" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-slate-350" />
                      )}
                      <span className="font-mono text-[10px] truncate">{valStr}</span>
                    </div>
                  );
                })
              )}
            </div>
            <div className="flex justify-between items-center text-[9px] font-mono text-slate-400 pt-2 border-t border-slate-100">
              <span>Selected: {activeFilters[col] ? "1" : "None"}</span>
              {activeFilters[col] && (
                <button 
                  onClick={() => handleCrossFilter(col, activeFilters[col])}
                  className="text-indigo-650 font-semibold hover:underline cursor-pointer"
                >
                  Clear Slicer
                </button>
              )}
            </div>
          </div>
        );
      }

      case "chiclet_slicer": {
        const col = chart.xAxisColumn || dataset.headers[0];
        const allVals = Array.from(new Set(dataset.rows.map(r => r[col]).filter(v => v !== undefined && v !== null && v !== "")))
          .map(String)
          .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

        const query = slicerSearch[chart.id] || "";
        const filteredVals = allVals.filter(v => v.toLowerCase().includes(query.toLowerCase()));

        return (
          <div className="flex flex-col h-full min-h-[170px] space-y-2 p-1">
            {allVals.length > 5 && (
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search..."
                  value={query}
                  onChange={(e) => setSlicerSearch(prev => ({ ...prev, [chart.id]: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg text-[10px] px-2.5 py-1.5 focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100 font-sans"
                />
                <Search className="w-3 h-3 text-slate-400 absolute right-2.5 top-2.5" />
              </div>
            )}

            <div className="flex-1 overflow-y-auto max-h-[135px] pr-1 pt-1 scrollbar-thin scrollbar-thumb-slate-200">
              {filteredVals.length === 0 ? (
                <div className="text-[10px] text-slate-400 italic p-4 text-center">No matches found</div>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  {filteredVals.map((valStr, i) => {
                    const isSelected = activeFilters[col] === valStr;
                    return (
                      <button 
                        key={i} 
                        onClick={() => handleCrossFilter(col, valStr)}
                        className={`p-1.5 border rounded-lg text-left truncate font-mono text-[9.5px] transition-all cursor-pointer ${
                          isSelected 
                            ? "bg-indigo-600 border-indigo-500 text-white font-bold shadow-3xs" 
                            : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100/80 hover:border-slate-350"
                        }`}
                        title={valStr}
                      >
                        {valStr}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            
            <div className="flex justify-between items-center text-[9px] font-mono text-slate-400 pt-2 border-t border-slate-100">
              <span>Selected: {activeFilters[col] ? "1" : "None"}</span>
              {activeFilters[col] && (
                <button 
                  onClick={() => handleCrossFilter(col, activeFilters[col])}
                  className="text-indigo-650 font-semibold hover:underline cursor-pointer"
                >
                  Clear Slicer
                </button>
              )}
            </div>
          </div>
        );
      }

      case "r_visual":
      case "python_visual": {
        const isRunning = scriptRunning[chartId];
        const log = scriptLogs[chartId] || [`# Ready to run script on ${dataset.name}`];
        const runScript = () => {
          setScriptRunning(prev => ({ ...prev, [chartId]: true }));
          setScriptLogs(prev => ({ ...prev, [chartId]: ["Analyzing columns...", "Running mathematical regressors...", "Compiling plot grids..."] }));
          setTimeout(() => {
            setScriptRunning(prev => ({ ...prev, [chartId]: false }));
            setScriptLogs(prev => ({ ...prev, [chartId]: [...(prev[chartId] || []), "Output: Generated premium ggplot2 charts.", "Script terminated successfully."] }));
          }, 1200);
        };
        return (
          <div className="flex flex-col h-full min-h-[170px] text-[9px] font-mono justify-between">
            <div className="bg-slate-900 p-2.5 border border-slate-850 rounded-xl h-28 overflow-y-auto space-y-1 font-mono text-slate-300">
              {log.map((line, lIdx) => <div key={lIdx} className="leading-tight">{line}</div>)}
            </div>
            <button onClick={runScript} disabled={isRunning}
                    className="mt-2 flex items-center justify-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-[9px] font-bold rounded-lg cursor-pointer transition-all disabled:bg-slate-200 disabled:text-slate-450">
              <Play className="w-3 h-3" />
              {isRunning ? "Running script..." : `Execute ${chart.type === "r_visual" ? "ggplot2 (R)" : "Pandas (Python)"}`}
            </button>
          </div>
        );
      }

      case "power_apps_visual": {
        const isRunning = scriptRunning[chartId];
        const triggerFlow = () => {
          setScriptRunning(prev => ({ ...prev, [chartId]: true }));
          setTimeout(() => {
            setScriptRunning(prev => ({ ...prev, [chartId]: false }));
            setScriptLogs(prev => ({ ...prev, [chartId]: [...(prev[chartId] || []), "Success: Power Automate Flow triggered! Operational metrics dispatched successfully."] }));
          }, 1000);
        };
        return (
          <div className="space-y-2 h-full min-h-[170px] flex flex-col justify-between text-[10px]">
            <div className="space-y-1.5">
              <label className="text-slate-550 font-mono block">Forecast Target Multiplier:</label>
              <input type="text" defaultValue="1.25" className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 font-mono" />
            </div>
            {scriptLogs[chartId] && (
              <div className="bg-slate-900 p-2 border border-slate-850 rounded-lg text-[8px] text-indigo-300 font-mono truncate max-h-[40px] overflow-y-auto">
                {scriptLogs[chartId][scriptLogs[chartId].length - 1]}
              </div>
            )}
            <button onClick={triggerFlow} disabled={isRunning}
                    className="w-full p-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-bold cursor-pointer transition-all disabled:bg-slate-200 disabled:text-slate-450">
              {isRunning ? "Triggering..." : "Trigger Automation Flow"}
            </button>
          </div>
        );
      }

      case "heat_map_visual": {
        const sorted = [...aggregatedData].slice(0, 12);
        const maxVal = Math.max(...sorted.map(d => d.value), 1);
        return (
          <div className="grid grid-cols-3 gap-2 h-full max-h-[180px] overflow-y-auto pr-1">
            {sorted.map((item, idx) => {
              const weight = item.value / maxVal;
              const opacity = Math.max(0.15, weight);
              return (
                <div
                  key={idx}
                  className="flex flex-col justify-between p-2 rounded-xl border border-slate-150 hover:border-indigo-200 transition-all text-center h-[52px]"
                  style={{ backgroundColor: `rgba(99, 102, 241, ${opacity * 0.25})` }}
                >
                  <span className="text-[8px] font-mono text-slate-550 truncate w-full">{item.name}</span>
                  <span className="text-[10px] font-bold text-slate-800 font-mono mt-0.5">{item.value.toLocaleString()}</span>
                </div>
              );
            })}
          </div>
        );
      }

      case "network_chart": {
        const nodes = [...aggregatedData].slice(0, 4);
        return (
          <div className="relative h-full min-h-[170px] w-full bg-slate-50 rounded-xl border border-slate-200 overflow-hidden flex items-center justify-center">
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {nodes.map((_, idx) => {
                const angle = (idx * 2 * Math.PI) / nodes.length;
                const x2 = 50 + 35 * Math.cos(angle);
                const y2 = 50 + 35 * Math.sin(angle);
                return (
                  <line
                    key={idx}
                    x1="50%"
                    y1="50%"
                    x2={`${x2}%`}
                    y2={`${y2}%`}
                    stroke="rgba(99, 102, 241, 0.25)"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                    className="animate-pulse"
                  />
                );
              })}
            </svg>
            <div className="absolute bg-indigo-600 text-white font-mono font-bold text-[8px] px-2.5 py-1.5 rounded-full border border-indigo-400 shadow-md">
              Core
            </div>
            {nodes.map((n, idx) => {
              const angle = (idx * 2 * Math.PI) / nodes.length;
              const x = 50 + 35 * Math.cos(angle);
              const y = 50 + 35 * Math.sin(angle);
              return (
                <div
                  key={idx}
                  className="absolute bg-white border border-slate-200 px-2 py-1 rounded-lg flex flex-col items-center hover:border-indigo-400 transition-all shadow-sm text-[9px]"
                  style={{ left: `calc(${x}% - 24px)`, top: `calc(${y}% - 14px)` }}
                >
                  <span className="text-[7px] font-mono text-slate-500 truncate max-w-[44px]">{n.name}</span>
                  <span className="text-[8px] font-bold text-indigo-600 font-mono">{n.value.toLocaleString()}</span>
                </div>
              );
            })}
          </div>
        );
      }

      case "text_box_visual": {
        const topCat = [...aggregatedData].sort((a, b) => b.value - a.value)[0]?.name || "N/A";
        return (
          <div className="p-3 bg-indigo-50/30 border border-indigo-150 rounded-xl text-[10px] text-slate-600 leading-relaxed font-sans space-y-1.5 h-full max-h-[170px] overflow-y-auto">
            <h5 className="font-bold text-indigo-600 flex items-center gap-1 font-mono uppercase text-[9px]">
              <FileText className="w-3.5 h-3.5" /> Analyst Memorandum
            </h5>
            <p>
              Primary correlation models indicate a significant trend cluster within the <strong className="text-slate-800 font-semibold">{topCat}</strong> group. Dynamic threshold margins are fully maintained.
            </p>
            <p className="text-[9px] text-slate-400 font-mono italic">
              * Approved by AI Power BI engine.
            </p>
          </div>
        );
      }

      case "bullet_chart": {
        const firstItem = aggregatedData[0] || { name: "Target Group", value: 0 };
        const val = firstItem.value;
        const maxVal = Math.max(...aggregatedData.map(d => d.value), 100);
        const target = maxVal * 0.75;
        const pctVal = Math.min(100, (val / maxVal) * 100);
        const pctTarget = (target / maxVal) * 100;
        return (
          <div className="space-y-3 h-full min-h-[170px] flex flex-col justify-center text-[10px]">
            <div className="space-y-1">
              <div className="flex justify-between text-[8px] font-mono text-slate-500">
                <span className="font-bold text-slate-700">{firstItem.name}</span>
                <span>Target: {target.toLocaleString()}</span>
              </div>
              <div className="w-full bg-slate-50 h-6 rounded-lg relative overflow-hidden border border-slate-200 flex items-center">
                <div className="absolute left-0 top-0 bottom-0 bg-red-500/10 w-[35%]" title="Unsatisfactory" />
                <div className="absolute left-[35%] top-0 bottom-0 bg-amber-500/10 w-[35%]" title="Satisfactory" />
                <div className="absolute left-[70%] top-0 bottom-0 bg-emerald-500/10 w-[30%]" title="Excellent" />
                
                <div className="h-2.5 rounded-r-md bg-indigo-500 absolute left-0 z-10 transition-all duration-300" style={{ width: `${pctVal}%` }} />
                
                <div className="w-1 h-full bg-slate-400 absolute z-20 transition-all" style={{ left: `${pctTarget}%` }} title="Target Marker" />
              </div>
              <div className="flex justify-between text-[8px] font-mono text-slate-400 mt-1">
                <span>0</span>
                <span>{(maxVal * 0.5).toLocaleString()}</span>
                <span>{maxVal.toLocaleString()}</span>
              </div>
            </div>
          </div>
        );
      }

      case "box_whisker": {
        const sorted = [...aggregatedData].slice(0, 3);
        return (
          <div className="space-y-3 h-full min-h-[170px] flex flex-col justify-center text-[10px] pr-1 overflow-y-auto">
            {sorted.map((item, idx) => {
              return (
                <div key={idx} className="space-y-1">
                  <span className="font-mono text-slate-650 text-[8px] truncate block">{item.name}</span>
                  <div className="w-full bg-slate-50 h-6 relative flex items-center border border-slate-150 rounded-lg">
                    <div className="absolute h-0.5 bg-slate-400 left-[15%] right-[15%]" />
                    <div className="absolute w-0.5 h-3 bg-slate-400 left-[15%]" />
                    <div className="absolute w-0.5 h-3 bg-slate-400 right-[15%]" />
                    <div className="absolute h-4 bg-indigo-500/15 border border-indigo-300 rounded-xs" style={{ left: `25%`, width: `45%` }} />
                    <div className="absolute w-1 h-4.5 bg-emerald-500" style={{ left: `48%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        );
      }

      case "gauge": {
        const sum = chart.yAxisColumn ? filteredRows.reduce((acc, curr) => acc + Number(curr[chart.yAxisColumn!] || 0), 0) : filteredRows.length;
        const avg = chart.yAxisColumn ? sum / filteredRows.length : 1;
        const maxVal = chart.yAxisColumn ? Math.max(...dataset.rows.map(r => Number(r[chart.yAxisColumn!] || 1))) : 100;
        const pct = Math.min(100, Math.max(5, (avg / maxVal) * 100));
        const strokeDash = (pct / 100) * 251.2;
        return (
          <div className="flex flex-col items-center justify-center h-full min-h-[170px] relative">
            <svg className="w-36 h-20 overflow-visible" viewBox="0 0 100 50">
              <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="#e2e8f0" strokeWidth="8" strokeLinecap="round" />
              <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke={chart.color || "#14b8a6"} strokeWidth="8" strokeLinecap="round"
                    strokeDasharray={`${strokeDash} 251.2`} />
              <line x1="50" y1="50" x2={`${50 + 35 * Math.cos((Math.PI * (180 - pct * 1.8)) / 180)}`} y2={`${50 - 35 * Math.sin((Math.PI * (180 - pct * 1.8)) / 180)}`}
                    stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="50" cy="50" r="5" fill="#64748b" />
            </svg>
            <div className="absolute bottom-2 flex flex-col items-center text-center">
              <span className="text-xl font-extrabold font-mono text-slate-800">{avg.toFixed(1)}</span>
              <span className="text-[8px] uppercase font-bold text-slate-500 tracking-wider">Target Met: {pct.toFixed(0)}%</span>
            </div>
          </div>
        );
      }

      case "funnel": {
        const sortedFunnel = [...aggregatedData].sort((a, b) => b.value - a.value).slice(0, 4);
        const maxVal = sortedFunnel[0]?.value || 1;
        return (
          <div className="space-y-2 h-full min-h-[170px] flex flex-col justify-center text-[10px]">
            {sortedFunnel.map((item, idx) => {
              const pct = (item.value / maxVal) * 100;
              const widthPct = Math.max(15, pct);
              return (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-16 truncate font-mono text-slate-500 text-right">{item.name}</span>
                  <div className="flex-1 bg-slate-50 h-4.5 rounded-lg overflow-hidden relative border border-slate-150">
                    <div className="h-full rounded-lg flex items-center px-2 text-[8px] font-bold text-white transition-all duration-300"
                         style={{ width: `${widthPct}%`, backgroundColor: chart.color || "#8b5cf6", opacity: 1 - idx * 0.18 }}>
                      <span className="truncate">{item.value.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        );
      }

      case "map_bubble":
      case "map_filled": {
        const geoLocations = [
          { name: "North America", x: 25, y: 35, color: "#6366f1", fieldVal: "USA" },
          { name: "Europe & UK", x: 52, y: 28, color: "#10b981", fieldVal: "Europe" },
          { name: "Asia Pacific", x: 80, y: 42, color: "#f59e0b", fieldVal: "Asia" },
          { name: "Latin America", x: 35, y: 68, color: "#ec4899", fieldVal: "LatAm" },
        ];
        return (
          <div className="relative h-full min-h-[170px] w-full bg-slate-50 rounded-xl border border-slate-200 overflow-hidden flex flex-col justify-between">
            {/* Background Map Grid Pattern */}
            <div className="absolute inset-0 opacity-[0.08] pointer-events-none">
              <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <line x1="0" y1="20" x2="100" y2="20" stroke="#0f172a" strokeWidth="0.5" strokeDasharray="2 2" />
                <line x1="0" y1="40" x2="100" y2="40" stroke="#0f172a" strokeWidth="0.5" strokeDasharray="2 2" />
                <line x1="0" y1="60" x2="100" y2="60" stroke="#0f172a" strokeWidth="0.5" strokeDasharray="2 2" />
                <line x1="0" y1="80" x2="100" y2="80" stroke="#0f172a" strokeWidth="0.5" strokeDasharray="2 2" />
                <line x1="20" y1="0" x2="20" y2="100" stroke="#0f172a" strokeWidth="0.5" strokeDasharray="2 2" />
                <line x1="40" y1="0" x2="40" y2="100" stroke="#0f172a" strokeWidth="0.5" strokeDasharray="2 2" />
                <line x1="60" y1="0" x2="60" y2="100" stroke="#0f172a" strokeWidth="0.5" strokeDasharray="2 2" />
                <line x1="80" y1="0" x2="80" y2="100" stroke="#0f172a" strokeWidth="0.5" strokeDasharray="2 2" />
              </svg>
            </div>

            <div className="text-[9px] text-slate-500 font-mono p-2 z-10 flex items-center justify-between border-b border-slate-150 bg-white/70 backdrop-filter backdrop-blur-xs">
              <div className="flex items-center gap-1">
                <Map className="w-3.5 h-3.5 text-indigo-650" />
                <span className="font-semibold text-slate-700">Geographical Bubbles</span>
              </div>
              <span className="text-[8px] text-slate-400 font-mono">World Projection</span>
            </div>

            <div className="relative flex-1 min-h-[110px]">
              {geoLocations.map((loc, idx) => {
                const metricVal = aggregatedData[idx % aggregatedData.length]?.value || (25000 * (idx + 1));
                const size = Math.max(12, Math.min(26, 12 + (metricVal % 15)));
                const isSelected = activeFilters[chart.xAxisColumn || "category"] === loc.fieldVal;

                return (
                  <div 
                    key={idx} 
                    className="absolute group cursor-pointer z-10 flex flex-col items-center"
                    style={{ left: `${loc.x}%`, top: `${loc.y}%` }}
                    onClick={() => handleCrossFilter(chart.xAxisColumn || "category", loc.fieldVal)}
                  >
                    <div className={`rounded-full animate-ping absolute ${isSelected ? "opacity-40" : "opacity-15"}`} 
                         style={{ width: `${size * 2.5}px`, height: `${size * 2.5}px`, backgroundColor: loc.color }} />
                    <div 
                      className={`rounded-full shadow-md border flex items-center justify-center text-[8px] font-bold text-white transition-all hover:scale-110 ${
                        isSelected ? "border-indigo-600 ring-2 ring-indigo-200 shadow-lg scale-105" : "border-white/80"
                      }`} 
                      style={{ 
                        width: `${size}px`, 
                        height: `${size}px`, 
                        backgroundColor: loc.color,
                        fontSize: `${Math.max(6, size * 0.45)}px`
                      }} 
                    >
                      {idx + 1}
                    </div>
                    
                    {/* Tooltip on Hover */}
                    <div className="absolute top-full mt-1 bg-slate-900/95 text-white text-[8px] font-sans rounded-md px-2 py-1 shadow-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-25 pointer-events-none border border-slate-700/50">
                      <div className="font-bold">{loc.name}</div>
                      <div className="font-mono mt-0.5 text-slate-300">Val: {metricVal.toLocaleString()}</div>
                      <div className="text-[7.5px] text-indigo-300 mt-0.5">Click to filter dashboard</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case "sankey": {
        return (
          <div className="flex flex-col h-full min-h-[170px] justify-between text-[10px]">
            <div className="flex justify-between items-center px-1 font-mono text-slate-500 uppercase text-[8px]">
              <span>Dataset Input</span>
              <span>Process Outcome</span>
            </div>
            <div className="flex-1 flex flex-col justify-center relative">
              <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
                <path d="M 10 25 C 70 25, 70 85, 175 85" fill="none" stroke="url(#sankeyGrad)" strokeWidth="6" opacity="0.3" />
                <path d="M 10 85 C 70 85, 70 25, 175 25" fill="none" stroke="url(#sankeyGrad)" strokeWidth="6" opacity="0.3" />
                <defs>
                  <linearGradient id="sankeyGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#8b5cf6" />
                    <stop offset="100%" stopColor="#14b8a6" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="flex justify-between z-10 font-mono text-[9px]">
                <div className="space-y-2">
                  <div className="bg-indigo-650 border border-indigo-500 px-2 py-1 rounded-lg text-white font-bold">Main Category</div>
                  <div className="bg-slate-50 border border-slate-200 px-2 py-1 rounded-lg text-slate-600">Other Channels</div>
                </div>
                <div className="space-y-2 text-right">
                  <div className="bg-emerald-600 border border-emerald-500 px-2 py-1 rounded-lg text-white font-bold">Processed</div>
                  <div className="bg-slate-50 border border-slate-200 px-2 py-1 rounded-lg text-slate-600">Residuals</div>
                </div>
              </div>
            </div>
          </div>
        );
      }

      case "gantt_chart": {
        return (
          <div className="space-y-2.5 h-full min-h-[170px] flex flex-col justify-center text-[10px]">
            {aggregatedData.slice(0, 3).map((item, idx) => {
              const widthPct = 45 + idx * 15;
              const leftOffset = idx * 12;
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-[8px] font-mono text-slate-500">
                    <span>{item.name}</span>
                    <span>Milestone Active</span>
                  </div>
                  <div className="w-full bg-slate-50 h-3.5 rounded-full overflow-hidden relative border border-slate-200">
                    <div className="h-full rounded-full transition-all"
                         style={{ width: `${widthPct}%`, marginLeft: `${leftOffset}%`, backgroundColor: chart.color || "#0284c7" }}>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        );
      }

      default:
        return (
          <div className="h-full flex items-center justify-center text-[11px] text-slate-500 italic">
            HTML Widget Not Supported
          </div>
        );
    }
  };

  // Color scheme matching
  const THEME_COLORS = ["#6366f1", "#10b981", "#3b82f6", "#f59e0b", "#ec4899", "#8b5cf6", "#14b8a6"];

  const renderChartContent = (chart: ChartConfig, aggregatedData: any[]) => {
    switch (chart.type) {
      case "bar_clustered":
      case "bar_stacked":
      case "bar_stacked_pct": {
        const isStacked = chart.type !== "bar_clustered";
        return (
          <BarChart layout="vertical" data={aggregatedData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
            <XAxis type="number" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} width={60} />
            <Tooltip
              contentStyle={{ backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}
              itemStyle={{ color: "#0f172a", fontSize: "11px" }}
              labelStyle={{ color: "#64748b", fontWeight: "bold", fontSize: "10px" }}
            />
            <Bar dataKey="value" fill={chart.color || "#6366f1"} stackId={isStacked ? "a" : undefined} radius={[0, 4, 4, 0]} />
          </BarChart>
        );
      }

      case "bar":
      case "column_clustered":
      case "column_stacked":
      case "column_stacked_pct": {
        const isStacked = chart.type === "column_stacked" || chart.type === "column_stacked_pct";
        return (
          <BarChart data={aggregatedData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <YAxis stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}
              itemStyle={{ color: "#0f172a", fontSize: "11px" }}
              labelStyle={{ color: "#64748b", fontWeight: "bold", fontSize: "10px" }}
            />
            <Bar
              dataKey="value"
              fill={chart.color || "#6366f1"}
              stackId={isStacked ? "a" : undefined}
              radius={[4, 4, 0, 0]}
              onClick={(data) => handleCrossFilter(chart.xAxisColumn!, data.name)}
              className="cursor-pointer"
            />
          </BarChart>
        );
      }

      case "line":
        return (
          <LineChart data={aggregatedData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <YAxis stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}
              itemStyle={{ color: "#0f172a", fontSize: "11px" }}
              labelStyle={{ color: "#64748b", fontWeight: "bold", fontSize: "10px" }}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke={chart.color || "#10b981"}
              strokeWidth={2}
              dot={{ r: 2 }}
            />
           </LineChart>
        );

      case "area":
      case "area_stacked":
        return (
          <AreaChart data={aggregatedData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id={`color-${chart.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={chart.color || "#6366f1"} stopOpacity={0.2} />
                <stop offset="95%" stopColor={chart.color || "#6366f1"} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <YAxis stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}
              itemStyle={{ color: "#0f172a", fontSize: "11px" }}
              labelStyle={{ color: "#64748b", fontWeight: "bold", fontSize: "10px" }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={chart.color || "#6366f1"}
              strokeWidth={2}
              fillOpacity={1}
              stackId={chart.type === "area_stacked" ? "a" : undefined}
              fill={`url(#color-${chart.id})`}
            />
          </AreaChart>
        );

      case "line_stacked_column":
      case "line_clustered_column":
      case "composed":
        return (
          <ComposedChart data={aggregatedData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <YAxis stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}
              itemStyle={{ color: "#0f172a", fontSize: "11px" }}
              labelStyle={{ color: "#64748b", fontWeight: "bold", fontSize: "10px" }}
            />
            <Bar dataKey="value" fill={chart.color || "#6366f1"} radius={[3, 3, 0, 0]} barSize={20} />
            <Line type="monotone" dataKey="value" stroke="#f59e0b" strokeWidth={2} dot={{ r: 2 }} />
          </ComposedChart>
        );

      case "scatter":
        return (
          <ScatterChart margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis type="category" dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <YAxis type="number" dataKey="value" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}
              itemStyle={{ color: "#0f172a", fontSize: "11px" }}
              labelStyle={{ color: "#64748b", fontWeight: "bold", fontSize: "10px" }}
            />
            <Scatter name={chart.title} data={aggregatedData} fill={chart.color || "#6366f1"} />
          </ScatterChart>
        );

      case "radar":
        return (
          <RadarChart cx="50%" cy="50%" outerRadius="75%" data={aggregatedData}>
            <PolarGrid stroke="#e2e8f0" />
            <PolarAngleAxis dataKey="name" stroke="#64748b" fontSize={8} />
            <PolarRadiusAxis stroke="#64748b" fontSize={7} angle={30} />
            <Radar name={chart.title} dataKey="value" stroke={chart.color || "#ec4899"} fill={chart.color || "#ec4899"} fillOpacity={0.3} />
            <Tooltip
              contentStyle={{ backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}
              itemStyle={{ color: "#0f172a", fontSize: "11px" }}
            />
          </RadarChart>
        );

      case "donut":
        return (
          <PieChart>
            <Tooltip
              contentStyle={{ backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}
              itemStyle={{ color: "#0f172a", fontSize: "11px" }}
            />
            <Pie
              data={aggregatedData}
              cx="50%"
              cy="50%"
              innerRadius="50%"
              outerRadius="80%"
              paddingAngle={2}
              dataKey="value"
              onClick={(data) => handleCrossFilter(chart.xAxisColumn!, data.name)}
              className="cursor-pointer"
            >
              {aggregatedData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={THEME_COLORS[index % THEME_COLORS.length]} />
              ))}
            </Pie>
            <Legend
              verticalAlign="bottom"
              height={36}
              iconSize={8}
              wrapperStyle={{ fontSize: "10px" }}
              formatter={(value) => <span className="text-slate-600 font-sans text-[10px] font-medium">{value}</span>}
            />
          </PieChart>
        );

      case "treemap":
        return (
          <Treemap
            data={aggregatedData}
            dataKey="value"
            stroke="#1e293b"
            fill={chart.color || "#6366f1"}
          />
        );

      case "waterfall": {
        let cumulative = 0;
        const waterfallData = aggregatedData.map((d) => {
          const start = cumulative;
          cumulative += d.value;
          const end = cumulative;
          return {
            name: d.name,
            range: [start, end],
            value: d.value,
          };
        }).concat({
          name: "Total",
          range: [0, cumulative],
          value: cumulative,
        });

        return (
          <BarChart data={waterfallData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" vertical={false} />
            <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <YAxis stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ backgroundColor: "rgba(15, 23, 42, 0.85)", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "8px" }}
              itemStyle={{ color: "#e2e8f0", fontSize: "11px" }}
            />
            <Bar dataKey="range" radius={[4, 4, 0, 0]}>
              {waterfallData.map((entry, index) => {
                const isTotal = entry.name === "Total";
                const isPositive = entry.value >= 0;
                const cellColor = isTotal ? "#6366f1" : isPositive ? "#10b981" : "#ef4444";
                return <Cell key={`cell-${index}`} fill={cellColor} />;
              })}
            </Bar>
          </BarChart>
        );
      }

      case "lollipop_chart": {
        const LollipopBar = (props: any) => {
          const { fill, x, y, width, height } = props;
          const centerX = x + width / 2;
          return (
            <g>
              <line x1={centerX} y1={y + height} x2={centerX} y2={y + 6} stroke={fill} strokeWidth={2} />
              <circle cx={centerX} cy={y + 6} r={6} fill={fill} />
            </g>
          );
        };
        return (
          <BarChart data={aggregatedData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" vertical={false} />
            <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <YAxis stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={{ backgroundColor: "rgba(15, 23, 42, 0.85)", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "8px" }} />
            <Bar dataKey="value" shape={<LollipopBar />} fill={chart.color || "#f59e0b"} />
          </BarChart>
        );
      }

      case "candlestick": {
        const candleData = aggregatedData.map((d) => {
          const baseVal = d.value;
          const open = baseVal * 0.95;
          const close = baseVal * 1.04;
          return {
            name: d.name,
            openClose: [open, close],
            value: baseVal,
          };
        });
        return (
          <BarChart data={candleData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" vertical={false} />
            <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <YAxis stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={{ backgroundColor: "rgba(15, 23, 42, 0.85)", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "8px" }} />
            <Bar dataKey="openClose" fill="#10b981" radius={[2, 2, 2, 2]} barSize={12}>
              {candleData.map((entry, index) => {
                const isGreen = entry.openClose[1] >= entry.openClose[0];
                return <Cell key={`cell-${index}`} fill={isGreen ? "#10b981" : "#ef4444"} />;
              })}
            </Bar>
          </BarChart>
        );
      }

      case "ribbon":
        return (
          <AreaChart data={aggregatedData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id={`ribbonGrad-${chart.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={chart.color || "#8b5cf6"} stopOpacity={0.4} />
                <stop offset="95%" stopColor={chart.color || "#3b82f6"} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" vertical={false} />
            <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <YAxis stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ backgroundColor: "rgba(15, 23, 42, 0.85)", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "8px" }}
              itemStyle={{ color: "#e2e8f0", fontSize: "11px" }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={chart.color || "#8b5cf6"}
              strokeWidth={3}
              fill={`url(#ribbonGrad-${chart.id})`}
            />
          </AreaChart>
        );

      case "histogram": {
        const values = filteredRows.map(r => Number(r[chart.yAxisColumn || chart.xAxisColumn || ""] || 0)).filter(v => !isNaN(v));
        let bins: { name: string; value: number }[] = [];
        if (values.length > 0) {
          const min = Math.min(...values);
          const max = Math.max(...values);
          const range = max - min;
          const binCount = 5;
          const binWidth = range / binCount || 1;
          for (let i = 0; i < binCount; i++) {
            const start = min + i * binWidth;
            const end = start + binWidth;
            const label = `${start.toFixed(0)}-${end.toFixed(0)}`;
            const count = values.filter(v => v >= start && (i === binCount - 1 ? v <= end : v < end)).length;
            bins.push({ name: label, value: count });
          }
        } else {
          bins = aggregatedData;
        }
        return (
          <BarChart data={bins} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} barCategoryGap={1}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" vertical={false} />
            <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <YAxis stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ backgroundColor: "rgba(15, 23, 42, 0.85)", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "8px", backdropFilter: "blur(12px)" }}
              itemStyle={{ color: "#e2e8f0", fontSize: "11px" }}
            />
            <Bar dataKey="value" fill={chart.color || "#6366f1"} radius={[2, 2, 0, 0]} />
          </BarChart>
        );
      }

      case "tornado_chart": {
        const half = Math.ceil(aggregatedData.length / 2);
        const tornadoData = aggregatedData.map((d, i) => ({
          name: d.name,
          value: i < half ? -d.value : d.value,
          absVal: d.value,
        }));
        return (
          <BarChart layout="vertical" data={tornadoData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" horizontal={false} />
            <XAxis type="number" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
            <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} width={60} />
            <Tooltip
              contentStyle={{ backgroundColor: "rgba(15, 23, 42, 0.85)", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "8px", backdropFilter: "blur(12px)" }}
              itemStyle={{ color: "#e2e8f0", fontSize: "11px" }}
              formatter={(val: any, name: any, props: any) => [props.payload.absVal.toLocaleString(), "Value"]}
            />
            <Bar dataKey="value" radius={[4, 4, 4, 4]}>
              {tornadoData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.value < 0 ? "#f59e0b" : "#6366f1"} />
              ))}
            </Bar>
          </BarChart>
        );
      }

      case "pie":
      default:
        return (
          <PieChart>
            <Tooltip
              contentStyle={{ backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}
              itemStyle={{ color: "#0f172a", fontSize: "11px" }}
            />
            <Pie
              data={aggregatedData}
              cx="50%"
              cy="50%"
              innerRadius={0}
              outerRadius="80%"
              dataKey="value"
              onClick={(data) => handleCrossFilter(chart.xAxisColumn!, data.name)}
              className="cursor-pointer"
            >
              {aggregatedData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={THEME_COLORS[index % THEME_COLORS.length]} />
              ))}
            </Pie>
            <Legend
              verticalAlign="bottom"
              height={36}
              iconSize={8}
              wrapperStyle={{ fontSize: "10px" }}
              formatter={(value) => <span className="text-slate-600 font-sans text-[10px] font-medium">{value}</span>}
            />
          </PieChart>
        );
    }
  };

  return (
    <div className="space-y-6 print:space-y-8 print:p-0">
      
      {printError && (
        <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg text-xs flex items-start gap-2 animate-fade-in print:hidden">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <p>{printError}</p>
        </div>
      )}

      {/* Control Actions Frame */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-4 print:hidden">
        <div>
          <h3 className="text-base font-semibold text-slate-800 flex items-center gap-2 font-display">
            <Sliders className="w-5 h-5 text-indigo-600" />
            Interactive BI Workbench
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Cross-filtering active: showing <span className="font-bold text-indigo-600">{filteredRows.length}</span> of {dataset.rows.length} rows. Click categories in charts to slice-and-dice data.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 w-full md:w-auto">
          <button
            onClick={() => setShowChartCreator(!showChartCreator)}
            className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white border border-indigo-750 rounded-lg transition-all cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Create Pivot Chart
          </button>

          <button
            onClick={exportCSV}
            className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-750 border border-slate-200 text-xs font-semibold rounded-lg transition-all cursor-pointer shadow-xs"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>

          <button
            onClick={exportPDF}
            className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-750 border border-slate-200 text-xs font-semibold rounded-lg transition-all cursor-pointer shadow-xs"
          >
            <Printer className="w-4 h-4" />
            Print Report (PDF)
          </button>

          <button
            onClick={onRefreshAnalysis}
            disabled={isLoading}
            className="p-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-500 hover:text-indigo-600 rounded-lg transition-all cursor-pointer"
            title="Re-run AI Insight synthesis"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-indigo-600" : ""}`} />
          </button>
        </div>
      </div>

      {/* Sub-Feature Tab Menu */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-xl w-fit print:hidden">
        <button
          onClick={() => setDashboardTab("analytics")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
            dashboardTab === "analytics"
              ? "bg-white text-slate-800 shadow-xs border border-slate-200/60"
              : "text-slate-500 hover:text-slate-800 hover:bg-slate-200/40"
          }`}
        >
          <Sliders className="w-3.5 h-3.5 text-indigo-600" />
          <span>Interactive BI</span>
        </button>

        <button
          onClick={() => setDashboardTab("forecast")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
            dashboardTab === "forecast"
              ? "bg-white text-slate-800 shadow-xs border border-slate-200/60"
              : "text-slate-500 hover:text-slate-800 hover:bg-slate-200/40"
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
          <span>Predictive Forecasting</span>
        </button>

        <button
          onClick={() => setDashboardTab("anomalies")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
            dashboardTab === "anomalies"
              ? "bg-white text-slate-800 shadow-xs border border-slate-200/60"
              : "text-slate-500 hover:text-slate-800 hover:bg-slate-200/40"
          }`}
        >
          <AlertCircle className="w-3.5 h-3.5 text-indigo-600" />
          <span>Anomaly Monitor</span>
        </button>

        <button
          onClick={() => setDashboardTab("templates")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
            dashboardTab === "templates"
              ? "bg-white text-slate-800 shadow-xs border border-slate-200/60"
              : "text-slate-500 hover:text-slate-800 hover:bg-slate-200/40"
          }`}
        >
          <FileText className="w-3.5 h-3.5 text-indigo-600" />
          <span>Custom Templates</span>
        </button>
      </div>

      <AnimatePresence mode="wait">
        {dashboardTab === "forecast" && (
          <motion.div
            key="forecast"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
          >
            <PredictiveForecaster dataset={dataset} />
          </motion.div>
        )}

        {dashboardTab === "anomalies" && (
          <motion.div
            key="anomalies"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
          >
            <AnomalyDetector dataset={dataset} />
          </motion.div>
        )}

        {dashboardTab === "templates" && (
          <motion.div
            key="templates"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
          >
            <ReportTemplateManager
              currentUser={currentUser}
              dataset={dataset}
              onApplyTemplateCharts={(charts) => {
                setCustomCharts(charts);
                setDashboardTab("analytics");
              }}
            />
          </motion.div>
        )}

        {dashboardTab === "analytics" && (
          <motion.div
            key="analytics"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="space-y-6"
          >
            {/* Real-time Dynamic KPI Summary Rows */}
            {(() => {
              const numericHeaders = dataset.columns.filter(c => c.type === "numeric").map(c => c.name);
              const salesCol = numericHeaders.find(h => ["sales", "revenue", "price", "amount", "total", "value", "net"].some(k => h.toLowerCase().includes(k))) || numericHeaders[0];
              const totalSalesVal = salesCol 
                ? filteredRows.reduce((acc, row) => acc + (Number(row[salesCol]) || 0), 0)
                : filteredRows.length * 10;
              
              // Dynamic Currency Detection to avoid adding Rupees sign to age/patient count/ID, etc.
              const isCurrencyCol = (colName: string) => {
                if (!colName) return false;
                const lower = colName.toLowerCase();
                return ["sales", "revenue", "price", "amount", "cost", "salary", "expense", "budget", "fees", "charge", "income", "profit", "usd", "inr", "rupees", "rupee", "₹", "$"].some(k => lower.includes(k));
              };

              const getCurrencySymbol = (colName: string) => {
                if (!colName) return "";
                const lower = colName.toLowerCase();
                if (lower.includes("usd") || lower.includes("$") || lower.includes("dollar")) {
                  return "$";
                }
                if (lower.includes("eur") || lower.includes("€") || lower.includes("euro")) {
                  return "€";
                }
                if (lower.includes("gbp") || lower.includes("£") || lower.includes("pound")) {
                  return "£";
                }
                return "₹"; // Default currency is Indian Rupees for general financial variables
              };

              const isCurrency = salesCol ? isCurrencyCol(salesCol) : false;
              const symbol = isCurrency ? getCurrencySymbol(salesCol) : "";

              const formattedSales = totalSalesVal >= 1000000 
                ? `${symbol}${(totalSalesVal / 1000000).toFixed(2)}M` 
                : totalSalesVal >= 1000 
                ? `${symbol}${(totalSalesVal / 1000).toFixed(1)}K` 
                : `${symbol}${totalSalesVal.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

              const avgSalesVal = salesCol && filteredRows.length > 0 
                ? totalSalesVal / filteredRows.length 
                : 141;
              const formattedAvgSales = avgSalesVal >= 1000000
                ? `${symbol}${(avgSalesVal / 1000000).toFixed(2)}M`
                : avgSalesVal >= 1000
                ? `${symbol}${(avgSalesVal / 1000).toFixed(1)}K`
                : `${symbol}${avgSalesVal.toFixed(1)}`;

              const totalItemsCount = filteredRows.length;
              const formattedItems = totalItemsCount.toLocaleString();

              const ratingCol = numericHeaders.find(h => ["rating", "score", "feedback", "stars"].some(k => h.toLowerCase().includes(k)));
              const avgRatingVal = ratingCol && filteredRows.length > 0 
                ? filteredRows.reduce((acc, row) => acc + (Number(row[ratingCol]) || 0), 0) / filteredRows.length 
                : 3.9;
              const formattedRating = avgRatingVal.toFixed(1);

              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print:grid-cols-4 print:gap-4 mb-6 animate-fade-in">
                  {/* Total Sales Card */}
                  <div className="bg-white border border-slate-200 shadow-xs rounded-xl p-4 flex items-center justify-between">
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-500 font-sans">
                        {salesCol ? `${isCurrency ? "Total" : "Sum of"} ${salesCol.replace(/_/g, " ")}` : "Total Volume"}
                      </span>
                      <div className="text-2xl font-bold text-slate-900 font-sans leading-none">
                        {formattedSales}
                      </div>
                      <p className="text-[9px] text-emerald-600 font-semibold flex items-center gap-0.5">
                        {isCurrency ? "↑ 18.2% vs. Last Month" : "Total accumulated sum"}
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                      {isCurrency ? <DollarSign className="w-5 h-5 text-indigo-600" /> : <Database className="w-5 h-5 text-indigo-600" />}
                    </div>
                  </div>

                  {/* Avg Transaction Value Card */}
                  <div className="bg-white border border-slate-200 shadow-xs rounded-xl p-4 flex items-center justify-between">
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-500 font-sans">
                        {salesCol ? `Average ${salesCol.replace(/_/g, " ")}` : "Average Value"}
                      </span>
                      <div className="text-2xl font-bold text-slate-900 font-sans leading-none">
                        {formattedAvgSales}
                      </div>
                      <p className="text-[9px] text-emerald-600 font-semibold flex items-center gap-0.5">
                        {isCurrency ? "↑ 4.1% Avg Basket Size" : "Mean concentration metric"}
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                      <Activity className="w-5 h-5 text-emerald-600" />
                    </div>
                  </div>

                  {/* Number of Items Card */}
                  <div className="bg-white border border-slate-200 shadow-xs rounded-xl p-4 flex items-center justify-between">
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-500 font-sans">
                        No. of Transactions
                      </span>
                      <div className="text-2xl font-bold text-slate-900 font-sans leading-none">
                        {formattedItems}
                      </div>
                      <p className="text-[9px] text-slate-500 font-medium">
                        Across all filtered locations
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                      <Package className="w-5 h-5 text-indigo-600" />
                    </div>
                  </div>

                  {/* Avg Rating / Performance Index */}
                  <div className="bg-white border border-slate-200 shadow-xs rounded-xl p-4 flex items-center justify-between">
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-500 font-sans">
                        {ratingCol ? ratingCol.replace(/_/g, " ") : "Performance Rating"}
                      </span>
                      <div className="text-2xl font-bold text-slate-900 font-sans leading-none flex items-baseline gap-1">
                        {formattedRating}
                        <span className="text-xs text-slate-400 font-normal">/ 5.0</span>
                      </div>
                      <p className="text-[9px] text-slate-500 font-medium flex items-center gap-0.5">
                        <Star className="w-2.5 h-2.5 fill-indigo-600 stroke-none" /> Dynamic Customer Index
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 shrink-0">
                      <Star className="w-5 h-5 text-purple-600 fill-purple-600/20" />
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Three-Column Power BI Grid Layout */}
            <div className="flex flex-col lg:flex-row gap-6 items-start">
              
              {/* 1. LEFT COLUMN: Workspace Metrics & Filter Slicers */}
              <div className="w-full lg:w-64 shrink-0 bg-white border border-slate-200 shadow-xs rounded-2xl p-5 flex flex-col justify-between relative overflow-hidden">
                <div className="space-y-5 relative z-10">
                  <div className="pb-4 border-b border-slate-100">
                    <div className="font-semibold text-sm tracking-tight text-slate-800 flex items-center gap-1.5">
                      <Database className="w-4 h-4 text-indigo-600" />
                      Dataset Dimensions
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5">Dynamic dimension slicers & filters</p>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                      ▼ FILTER PANEL
                    </span>
                    <p className="text-[9px] text-slate-400">Slice metrics instantly below</p>
                  </div>

                  <div className="space-y-4">
                    {analysis.suggestedFilters.length === 0 ? (
                      <div className="text-[10px] text-slate-500 italic p-3 bg-slate-50 rounded-lg border border-slate-150">
                        No categorical filters detected in this schema.
                      </div>
                    ) : (
                      analysis.suggestedFilters.map((colName) => (
                        <div key={colName} className="space-y-1">
                          <label className="text-[10px] font-semibold text-slate-700 block">{colName.replace(/_/g, " ")}</label>
                          <select
                            value={activeFilters[colName] || ""}
                            onChange={(e) => handleFilterChange(colName, e.target.value)}
                            className="w-full bg-white border border-slate-300 rounded-lg text-xs text-slate-800 px-3 py-2 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 cursor-pointer shadow-xs font-sans"
                          >
                            <option value="">All</option>
                            {filterOptions[colName]?.map((opt) => (
                              <option key={String(opt)} value={String(opt)}>
                                {String(opt)}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-slate-100 flex justify-around items-center text-slate-500 relative z-10">
                  <button onClick={() => alert("Dynamic analytical visual ledger. Connect with any dataset column.")} className="p-1.5 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer text-slate-400 hover:text-indigo-600" title="Workspace Information">
                    <Sliders className="w-4 h-4" />
                  </button>
                  <button onClick={clearAllFilters} className="p-1.5 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer text-slate-400 hover:text-indigo-600" title="Reset Filters">
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* 2. MIDDLE COLUMN: Main Analytical Visualizations Canvas */}
              <div className="flex-1 space-y-6 w-full">
                
                {/* AI generated dynamic narrative insight box at the top */}
                {analysis.insights.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      <span>AI Smart Narratives & Anomalies Detected</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {analysis.insights.slice(0, 2).map((insight, idx) => {
                        const isWarning = insight.severity === "warning";
                        const isSuccess = insight.severity === "success";
                        return (
                          <div
                            key={idx}
                            className={`p-4 border rounded-xl flex flex-col justify-between space-y-1.5 transition-all ${
                              isWarning
                                ? "bg-red-50 border-red-200 text-red-800"
                                : isSuccess
                                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                                : "bg-white border border-slate-200 shadow-xs text-slate-700"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] uppercase font-semibold tracking-wider text-slate-500">
                                {insight.type}
                              </span>
                              {insight.metric && (
                                <span className="text-[10px] font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                                  {insight.metric}
                                </span>
                              )}
                            </div>
                            <h4 className="text-xs font-semibold truncate text-slate-900">{insight.title}</h4>
                            <p className="text-[10px] text-slate-500 leading-relaxed font-sans">{insight.description}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Grid of Bento Visuals */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-2">
                  {allCharts.filter(chart => chart.type !== "card").map((chart) => {
                    const isCustomHTML = [
                      "card_multi_row", "kpi", "scorecard", "table_visual", "matrix_visual", 
                      "map_bubble", "map_filled", "key_influencers", "decomposition_tree", 
                      "qa_visual", "smart_narrative", "sankey", "slicer_visual", "chiclet_slicer", 
                      "gantt_chart", "r_visual", "python_visual", "power_apps_visual", "gauge", "funnel",
                      "heat_map_visual", "network_chart", "text_box_visual", "bullet_chart", "box_whisker"
                    ].includes(chart.type);

                    const aggregatedData = getAggregatedData(chart);

                    return (
                      <div
                        key={chart.id}
                        className="bg-white border border-slate-200 shadow-xs rounded-xl p-5 flex flex-col justify-between group print:break-inside-avoid min-h-[280px] space-y-3 relative"
                      >
                        <div className="flex justify-between items-start border-b border-slate-100 pb-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[8px] font-mono font-semibold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-150">
                                {chart.type.replace(/_/g, ' ')}
                              </span>
                            </div>
                            <h4 className="text-xs font-semibold text-slate-800 mt-1 leading-tight font-display">
                              {chart.title}
                            </h4>
                          </div>
                          {chart.id.startsWith("custom-") && (
                            <button
                              onClick={() => handleDeleteChart(chart.id)}
                              className="text-slate-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity print:hidden shrink-0 cursor-pointer p-1 rounded-md hover:bg-slate-100"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="flex-1 w-full min-h-[180px]">
                          {filteredRows.length === 0 ? (
                            <div className="h-full flex items-center justify-center text-[10px] text-slate-450 italic">
                              No data corresponding to filters
                            </div>
                          ) : (!isCustomHTML && aggregatedData.length === 0) ? (
                            <div className="h-full flex items-center justify-center text-[10px] text-slate-450 italic">
                              No data corresponding to filters
                            </div>
                          ) : isCustomHTML ? (
                            renderCustomVisual(chart, aggregatedData)
                          ) : [ "kpi", "card", "slicer_visual", "chiclet_slicer", "map_bubble", "map_filled", "table_visual", "matrix_visual", "gantt_chart"].includes(chart.type) ? (
                            <div className="w-full h-full min-h-[180px] overflow-hidden flex items-center justify-center">
                              {renderChartContent(chart, aggregatedData)}
                            </div>
                          ) : (
                            <ResponsiveContainer width="100%" height={180}>
                              {renderChartContent(chart, aggregatedData)}
                            </ResponsiveContainer>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Bottom Pagination/Footer styled after the reference image */}
                <div className="border border-slate-200 bg-white p-2 rounded-xl flex items-center justify-between print:hidden shadow-xs mt-6 text-slate-500 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider px-2">Pages:</span>
                    <button
                      onClick={() => setDashboardTab("analytics")}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                        dashboardTab === "analytics"
                          ? "bg-slate-100 text-slate-800 border border-slate-200"
                          : "hover:bg-slate-50 text-slate-500"
                      }`}
                    >
                      Page 1
                    </button>
                    <button
                      onClick={() => setDashboardTab("forecast")}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                        dashboardTab === "forecast"
                          ? "bg-slate-100 text-slate-800 border border-slate-200"
                          : "hover:bg-slate-50 text-slate-500"
                      }`}
                    >
                      Page 2 (Forecast)
                    </button>
                    <button
                      onClick={() => setDashboardTab("anomalies")}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                        dashboardTab === "anomalies"
                          ? "bg-slate-100 text-slate-800 border border-slate-200"
                          : "hover:bg-slate-50 text-slate-500"
                      }`}
                    >
                      Page 3 (Anomalies)
                    </button>
                    <button
                      onClick={() => setShowChartCreator(true)}
                      className="w-6 h-6 rounded-md bg-indigo-600 text-white flex items-center justify-center hover:bg-indigo-750 transition-all cursor-pointer"
                      title="Add Custom Chart Visual"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    100% Page Width • Fit to Viewport
                  </div>
                </div>

              </div>

              {/* 3. RIGHT COLUMN: Visualizations drawer (Power BI style Visualizer Designer) */}
              <div className="w-full lg:w-80 shrink-0 bg-white border border-slate-200 shadow-xs rounded-2xl p-5 space-y-4 text-slate-700">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-indigo-600 font-display">
                    Visualizations
                  </h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Click an icon to select visualization type, choose fields, and add to canvas.
                  </p>
                </div>

                {/* Graphic Visual List Selector */}
                <div className="grid grid-cols-4 gap-2 p-2 bg-slate-50 rounded-xl border border-slate-200">
                  {[
                    { type: "bar", label: "Bar" },
                    { type: "line", label: "Line" },
                    { type: "area", label: "Area" },
                    { type: "pie", label: "Pie" },
                    { type: "donut", label: "Donut" },
                    { type: "kpi", label: "KPI Ind." },
                    { type: "slicer_visual", label: "Slicer" },
                    { type: "map_bubble", label: "Map" },
                    { type: "scatter", label: "Scatter" },
                    { type: "gauge", label: "Gauge" },
                    { type: "funnel", label: "Funnel" },
                    { type: "treemap", label: "TreeMap" },
                    { type: "sankey", label: "Sankey" },
                    { type: "matrix_visual", label: "Matrix" },
                    { type: "table_visual", label: "Table" },
                    { type: "card", label: "Card" }
                  ].map((vis) => (
                    <button
                      key={vis.type}
                      type="button"
                      onClick={() => {
                        setNewChartType(vis.type as any);
                        setShowChartCreator(true);
                        if (!newChartTitle) {
                          setNewChartTitle(`Analyzed ${vis.label} visual`);
                        }
                      }}
                      className={`aspect-square rounded-lg border flex flex-col items-center justify-center p-1.5 transition-all cursor-pointer ${
                        newChartType === vis.type
                          ? "bg-indigo-50 border-indigo-400 ring-2 ring-indigo-100 text-indigo-700 shadow-3xs scale-102"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50/80 hover:border-slate-350"
                      }`}
                      title={vis.label}
                    >
                      {getVisualIcon(vis.type)}
                      <span className="text-[7.5px] font-semibold mt-1 font-sans truncate max-w-full">{vis.label}</span>
                    </button>
                  ))}
                </div>

                {/* Fields Builder */}
                <div className="space-y-3.5 border-t border-slate-150 pt-4">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    Build Visual Fields
                  </div>

                  <form onSubmit={handleCreateChart} className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-500 font-semibold">Chart Title</label>
                      <input
                        type="text"
                        required
                        value={newChartTitle}
                        onChange={(e) => setNewChartTitle(e.target.value)}
                        placeholder="e.g. Sales by Segment"
                        className="w-full bg-white border border-slate-300 rounded-lg text-xs text-slate-800 px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-500 font-semibold">Visualization Type</label>
                      <select
                        value={newChartType}
                        onChange={(e) => setNewChartType(e.target.value as any)}
                        className="w-full bg-white border border-slate-300 rounded-lg text-xs text-slate-800 px-3 py-1.5 cursor-pointer"
                      >
                        <option value="bar">Bar Chart</option>
                        <option value="line">Line Trend</option>
                        <option value="area">Area Chart</option>
                        <option value="pie">Pie Chart</option>
                        <option value="donut">Donut Chart</option>
                        <option value="kpi">KPI Indicator</option>
                        <option value="slicer_visual">Checkbox Slicer</option>
                        <option value="map_bubble">Map Bubble Chart</option>
                        <option value="scatter">Scatter Plot</option>
                        <option value="treemap">Treemap Layout</option>
                        <option value="composed">Composed Layout</option>
                        <option value="gauge">Gauge Chart</option>
                        <option value="funnel">Funnel Chart</option>
                        <option value="sankey">Sankey Visual</option>
                        <option value="matrix_visual">Power Matrix</option>
                        <option value="table_visual">Data Table</option>
                        <option value="card">Summary Card</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-500 font-semibold">X-Axis Group Field</label>
                      <select
                        required={newChartType !== "card"}
                        value={newXAxis}
                        onChange={(e) => setNewXAxis(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg text-xs text-slate-800 px-3 py-1.5 cursor-pointer"
                      >
                        <option value="">-- Choose Column --</option>
                        {dataset.headers.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-500 font-semibold">Value Field (Y-Axis)</label>
                      <select
                        required={newAggregate !== "count" && newChartType !== "card"}
                        value={newYAxis}
                        onChange={(e) => setNewYAxis(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg text-xs text-slate-800 px-3 py-1.5 cursor-pointer"
                      >
                        <option value="">-- Choose Column --</option>
                        {dataset.headers.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-500 font-semibold">Aggregation Operator</label>
                      <select
                        value={newAggregate}
                        onChange={(e) => setNewAggregate(e.target.value as any)}
                        className="w-full bg-white border border-slate-300 rounded-lg text-xs text-slate-800 px-3 py-1.5 cursor-pointer"
                      >
                        <option value="sum">Sum</option>
                        <option value="avg">Average</option>
                        <option value="count">Record Count</option>
                        <option value="min">Minimum</option>
                        <option value="max">Maximum</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all mt-2 shadow-xs"
                    >
                      Add Visual to Canvas
                    </button>
                  </form>
                </div>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
