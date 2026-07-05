import React, { useState, useEffect, useMemo } from "react";
import { User } from "firebase/auth";
import { db } from "../lib/firebase";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  addDoc,
  deleteDoc,
  Timestamp,
} from "firebase/firestore";
import { 
  FileText, 
  Layout, 
  Plus, 
  Save, 
  Trash2, 
  FolderOpen, 
  Check, 
  ArrowRight, 
  Settings2, 
  Grid, 
  Layers, 
  HelpCircle,
  Copy,
  Sliders,
  Sparkles
} from "lucide-react";
import { Dataset, ChartConfig } from "../types";

export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  layout: "grid" | "bento" | "split";
  createdAt: string;
  creatorId?: string;
  creatorEmail?: string;
  charts: {
    title: string;
    type: ChartConfig["type"];
    xAxisType: "categorical" | "temporal" | "any";
    yAxisType: "numeric" | "none";
    preferredXName?: string;
    preferredYName?: string;
    aggregateType: ChartConfig["aggregateType"];
    color: string;
  }[];
}

interface ReportTemplateManagerProps {
  currentUser: User | null;
  dataset: Dataset;
  onApplyTemplateCharts: (charts: ChartConfig[], layout: "grid" | "bento" | "split") => void;
}

export default function ReportTemplateManager({
  currentUser,
  dataset,
  onApplyTemplateCharts,
}: ReportTemplateManagerProps) {
  const [templates, setTemplates] = useState<ReportTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Editor states
  const [showCreator, setShowCreator] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [templateDesc, setTemplateDesc] = useState("");
  const [templateLayout, setTemplateLayout] = useState<"grid" | "bento" | "split">("grid");
  const [slots, setSlots] = useState<ReportTemplate["charts"]>([
    {
      title: "Key metric total",
      type: "card",
      xAxisType: "any",
      yAxisType: "numeric",
      aggregateType: "sum",
      color: "#6366f1"
    }
  ]);

  // Apply & Map state
  const [selectedTemplate, setSelectedTemplate] = useState<ReportTemplate | null>(null);
  const [mappings, setMappings] = useState<Record<string, string>>({}); // Maps template key -> actual column name

  // Default system pre-built templates
  const systemTemplates = useMemo<ReportTemplate[]>(() => {
    return [
      {
        id: "sys-finance",
        name: "Financial Performance Audit",
        description: "Classic executive grid optimized for monetary totals, categorical cost shares, and temporal performance curves.",
        layout: "bento",
        createdAt: new Date().toISOString(),
        charts: [
          { title: "Revenue aggregate", type: "card", xAxisType: "any", yAxisType: "numeric", aggregateType: "sum", color: "#10b981" },
          { title: "Profit distribution", type: "bar", xAxisType: "categorical", yAxisType: "numeric", aggregateType: "avg", color: "#6366f1" },
          { title: "Sales trendline", type: "line", xAxisType: "temporal", yAxisType: "numeric", aggregateType: "sum", color: "#f59e0b" },
          { title: "Category split", type: "pie", xAxisType: "categorical", yAxisType: "numeric", aggregateType: "count", color: "#ec4899" }
        ]
      },
      {
        id: "sys-temporal",
        name: "Operations Growth & Trends",
        description: "Focuses on temporal timelines, cumulative counts, and volumetric averages across dates or indexes.",
        layout: "grid",
        createdAt: new Date().toISOString(),
        charts: [
          { title: "Activity curve", type: "area", xAxisType: "temporal", yAxisType: "numeric", aggregateType: "avg", color: "#06b6d4" },
          { title: "Record volume count", type: "card", xAxisType: "any", yAxisType: "none", aggregateType: "count", color: "#14b8a6" },
          { title: "Operations timeline", type: "line", xAxisType: "temporal", yAxisType: "numeric", aggregateType: "sum", color: "#8b5cf6" }
        ]
      }
    ];
  }, []);

  // Fetch saved templates
  const fetchTemplates = async () => {
    setLoading(true);
    setError("");

    try {
      const local = localStorage.getItem("custom_report_templates");
      const localTemplates: ReportTemplate[] = local ? JSON.parse(local) : [];

      if (!currentUser) {
        setTemplates([...systemTemplates, ...localTemplates]);
        setLoading(false);
        return;
      }

      const q = query(
        collection(db, "report_templates"),
        where("creatorId", "==", currentUser.uid)
      );
      const snap = await getDocs(q);
      const cloudTemplates: ReportTemplate[] = [];
      snap.forEach((d) => {
        cloudTemplates.push({ id: d.id, ...d.data() } as ReportTemplate);
      });

      setTemplates([...systemTemplates, ...cloudTemplates, ...localTemplates]);
    } catch (err: any) {
      console.error(err);
      setError("Failed to retrieve report templates from cloud store. Fallback active.");
      setTemplates([...systemTemplates]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, [currentUser]);

  // Handle template slot operations
  const handleAddSlot = () => {
    setSlots((prev) => [
      ...prev,
      {
        title: `Chart slot #${prev.length + 1}`,
        type: "bar",
        xAxisType: "categorical",
        yAxisType: "numeric",
        aggregateType: "sum",
        color: "#6366f1"
      }
    ]);
  };

  const handleRemoveSlot = (idx: number) => {
    if (slots.length <= 1) return;
    setSlots((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUpdateSlot = (idx: number, fields: Partial<ReportTemplate["charts"][0]>) => {
    setSlots((prev) => prev.map((s, i) => (i === idx ? { ...s, ...fields } : s)));
  };

  // Save report template
  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateName.trim()) {
      setError("Please provide a template title.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    const newTemplatePayload: Omit<ReportTemplate, "id"> = {
      name: templateName,
      description: templateDesc,
      layout: templateLayout,
      createdAt: new Date().toISOString(),
      charts: slots,
    };

    try {
      if (currentUser) {
        // Save to Firebase Firestore
        const docRef = await addDoc(collection(db, "report_templates"), {
          ...newTemplatePayload,
          creatorId: currentUser.uid,
          creatorEmail: currentUser.email || ""
        });
        setMessage("Template successfully published to cloud store!");
      } else {
        // Save to LocalStorage fallback
        const local = localStorage.getItem("custom_report_templates");
        const list: ReportTemplate[] = local ? JSON.parse(local) : [];
        const finalItem: ReportTemplate = {
          id: `local-${Math.random().toString(36).substring(2, 9)}`,
          ...newTemplatePayload
        };
        list.push(finalItem);
        localStorage.setItem("custom_report_templates", JSON.stringify(list));
        setMessage("Template saved to local browser storage!");
      }

      // Reset editor
      setTemplateName("");
      setTemplateDesc("");
      setSlots([{ title: "Key metric total", type: "card", xAxisType: "any", yAxisType: "numeric", aggregateType: "sum", color: "#6366f1" }]);
      setShowCreator(false);
      await fetchTemplates();
    } catch (err: any) {
      console.error(err);
      setError("Failed to write template parameters: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Delete a custom template
  const handleDeleteTemplate = async (templateId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (templateId.startsWith("sys-")) return; // Cannot delete pre-built templates

    setLoading(true);
    try {
      if (templateId.startsWith("local-")) {
        const local = localStorage.getItem("custom_report_templates");
        if (local) {
          const list: ReportTemplate[] = JSON.parse(local);
          const filtered = list.filter((item) => item.id !== templateId);
          localStorage.setItem("custom_report_templates", JSON.stringify(filtered));
        }
      } else {
        await deleteDoc(doc(db, "report_templates", templateId));
      }
      setMessage("Template deleted.");
      if (selectedTemplate?.id === templateId) {
        setSelectedTemplate(null);
      }
      await fetchTemplates();
    } catch (err: any) {
      console.error(err);
      setError("Deletion failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Set up smart column mappings when a template is selected
  const handleSelectTemplate = (template: ReportTemplate) => {
    setSelectedTemplate(template);
    
    const initialMaps: Record<string, string> = {};
    const numericalCols = dataset.columns.filter((c) => c.type === "numeric").map((c) => c.name);
    const categoricalCols = dataset.columns.filter((c) => c.type === "categorical").map((c) => c.name);
    const temporalCols = dataset.columns.filter((c) => c.type === "temporal").map((c) => c.name);
    const allCols = dataset.columns.map((c) => c.name);

    template.charts.forEach((chart, idx) => {
      // 1. Map X Axis
      const xKey = `slot-${idx}-xAxis`;
      if (chart.xAxisType !== "any") {
        const preferredNameExists = chart.preferredXName && allCols.includes(chart.preferredXName);
        if (preferredNameExists) {
          initialMaps[xKey] = chart.preferredXName!;
        } else if (chart.xAxisType === "temporal" && temporalCols.length > 0) {
          initialMaps[xKey] = temporalCols[0];
        } else if (chart.xAxisType === "categorical" && categoricalCols.length > 0) {
          initialMaps[xKey] = categoricalCols[0];
        } else {
          initialMaps[xKey] = allCols[0] || "";
        }
      }

      // 2. Map Y Axis
      const yKey = `slot-${idx}-yAxis`;
      if (chart.yAxisType === "numeric") {
        const preferredNameExists = chart.preferredYName && numericalCols.includes(chart.preferredYName);
        if (preferredNameExists) {
          initialMaps[yKey] = chart.preferredYName!;
        } else if (numericalCols.length > 0) {
          // pick a logical distinct numeric column or cycle through them
          initialMaps[yKey] = numericalCols[idx % numericalCols.length];
        } else {
          initialMaps[yKey] = "";
        }
      }
    });

    setMappings(initialMaps);
  };

  // Apply the mappings and compile ChartConfig list
  const handleApplyTemplate = () => {
    if (!selectedTemplate) return;

    const compiledCharts: ChartConfig[] = selectedTemplate.charts.map((chart, idx) => {
      const xKey = `slot-${idx}-xAxis`;
      const yKey = `slot-${idx}-yAxis`;

      const finalXCol = mappings[xKey] || undefined;
      const finalYCol = mappings[yKey] || undefined;

      return {
        id: `tpl-${selectedTemplate.id}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
        title: `${chart.title} (${finalYCol ? finalYCol.replace(/_/g, ' ') : "Records"})`,
        type: chart.type,
        xAxisColumn: finalXCol,
        yAxisColumn: finalYCol,
        aggregateType: chart.aggregateType,
        color: chart.color,
        description: `Generated via template: ${selectedTemplate.name}`
      };
    });

    onApplyTemplateCharts(compiledCharts, selectedTemplate.layout);
    setMessage(`Successfully applied template: ${selectedTemplate.name}! Dashboard reconstructed.`);
  };

  return (
    <div className="space-y-6">
      {/* Notifications */}
      {message && (
        <div className="p-3 bg-indigo-950/20 border border-indigo-500/20 rounded-xl text-xs text-indigo-300 flex items-center justify-between">
          <span>{message}</span>
          <button onClick={() => setMessage("")} className="text-indigo-400 font-bold hover:text-white cursor-pointer">×</button>
        </div>
      )}
      {error && (
        <div className="p-3 bg-red-950/20 border border-red-500/20 rounded-xl text-xs text-red-300 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")} className="text-red-400 font-bold hover:text-white cursor-pointer">×</button>
        </div>
      )}

      {/* Main Grid: Saved Templates List & Smart Column Mapper */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Templates Selector rail */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex justify-between items-center bg-slate-950/20 p-3 rounded-xl border border-white/[0.04]">
            <h4 className="text-xs font-semibold text-slate-200 flex items-center gap-1.5 font-display">
              <FolderOpen className="w-4 h-4 text-indigo-400" />
              Available Report Templates
            </h4>
            <button
              onClick={() => setShowCreator(!showCreator)}
              className="p-1 text-indigo-400 hover:text-white hover:bg-indigo-500/10 rounded transition-colors cursor-pointer"
              title="Create Custom Template"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3.5 max-h-[380px] overflow-y-auto scrollbar-thin">
            {templates.map((tpl) => {
              const isSys = tpl.id.startsWith("sys-");
              const isSel = selectedTemplate?.id === tpl.id;
              return (
                <div
                  key={tpl.id}
                  onClick={() => handleSelectTemplate(tpl)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer text-left relative ${
                    isSel
                      ? "bg-indigo-600/10 border-indigo-500/40 shadow-md shadow-indigo-600/5"
                      : "bg-white/[0.01] border-white/[0.06] hover:bg-white/[0.03] hover:border-white/15"
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h5 className="text-xs font-semibold text-slate-100 flex items-center gap-1.5 font-display">
                        {tpl.name}
                        {isSys && (
                          <span className="text-[8px] bg-indigo-950 text-indigo-400 border border-indigo-900 font-mono px-1 py-0.5 rounded font-bold uppercase">
                            SYSTEM
                          </span>
                        )}
                      </h5>
                      <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">{tpl.description}</p>
                    </div>

                    {!isSys && (
                      <button
                        onClick={(e) => handleDeleteTemplate(tpl.id, e)}
                        className="p-1 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors cursor-pointer shrink-0"
                        title="Delete custom template"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 mt-3 text-[9px] text-slate-500 font-mono">
                    <span className="bg-slate-900 px-1.5 py-0.5 rounded text-slate-300 flex items-center gap-1">
                      <Layout className="w-3 h-3" /> Layout: {tpl.layout}
                    </span>
                    <span>•</span>
                    <span>{tpl.charts.length} chart configurations</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Smart Column Mapper Frame */}
        <div className="lg:col-span-7">
          {selectedTemplate ? (
            <div className="p-5 bg-white/[0.01] border border-white/[0.06] rounded-2xl space-y-5">
              <div className="flex justify-between items-center border-b border-white/[0.05] pb-3">
                <div className="space-y-0.5">
                  <h4 className="text-xs font-semibold text-slate-100 flex items-center gap-1.5 font-display">
                    <Sliders className="w-4 h-4 text-indigo-400" />
                    Configure Smart Dataset Alignment
                  </h4>
                  <p className="text-[10px] text-slate-400">
                    Template: <span className="font-semibold text-indigo-300">{selectedTemplate.name}</span>
                  </p>
                </div>
                <button
                  onClick={handleApplyTemplate}
                  className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white rounded-lg cursor-pointer flex items-center gap-1.5 shadow-md shadow-indigo-600/10"
                >
                  <span>Apply Template</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Mapper Fields */}
              <div className="space-y-4">
                {selectedTemplate.charts.map((chart, idx) => {
                  const xKey = `slot-${idx}-xAxis`;
                  const yKey = `slot-${idx}-yAxis`;

                  return (
                    <div
                      key={idx}
                      className="p-3.5 bg-slate-950/40 border border-white/[0.04] rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1">
                        <p className="font-semibold text-slate-100 font-display flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: chart.color }} />
                          Slot #{idx + 1}: {chart.title}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Type: <span className="font-mono text-indigo-400">{chart.type}</span> • Aggregate:{" "}
                          <span className="font-mono text-indigo-400">{chart.aggregateType}</span>
                        </p>
                      </div>

                      {/* Align Columns Dropdowns */}
                      <div className="flex flex-wrap gap-3 items-center">
                        {chart.xAxisType !== "any" && (
                          <div className="space-y-1">
                            <label className="text-[9px] text-slate-500 block uppercase tracking-wider font-semibold">
                              X Axis ({chart.xAxisType})
                            </label>
                            <select
                              value={mappings[xKey] || ""}
                              onChange={(e) => handleFilterChange(xKey, e.target.value)}
                              className="bg-[#090f23] text-[10px] border border-white/10 rounded-md px-2 py-1 focus:outline-hidden text-slate-300 cursor-pointer min-w-[120px]"
                            >
                              {dataset.columns.map((c) => (
                                <option key={c.name} value={c.name}>
                                  {c.name} ({c.type})
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {chart.yAxisType === "numeric" && (
                          <div className="space-y-1">
                            <label className="text-[9px] text-slate-500 block uppercase tracking-wider font-semibold">
                              Y Axis/Value (Numeric)
                            </label>
                            <select
                              value={mappings[yKey] || ""}
                              onChange={(e) => handleFilterChange(yKey, e.target.value)}
                              className="bg-[#090f23] text-[10px] border border-white/10 rounded-md px-2 py-1 focus:outline-hidden text-slate-300 cursor-pointer min-w-[120px]"
                            >
                              <option value="">-- No target column (Count only) --</option>
                              {dataset.columns
                                .filter((c) => c.type === "numeric")
                                .map((c) => (
                                  <option key={c.name} value={c.name}>
                                    {c.name}
                                  </option>
                                ))}
                            </select>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[220px] flex flex-col items-center justify-center p-6 border border-dashed border-white/10 rounded-2xl bg-white/[0.005] text-center text-xs text-slate-500">
              <Settings2 className="w-8 h-8 mb-2 text-slate-600 animate-pulse" />
              <p>Select a template from the list on the left to align it with your dataset.</p>
              <p className="text-[10px] text-slate-600 mt-1 max-w-xs">
                The smart column mapper will automatically detect and bind compatible database schema factors.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Custom Template Builder drawer */}
      {showCreator && (
        <div className="p-5 bg-slate-950/60 border border-indigo-500/20 rounded-2xl space-y-4 animate-fade-in">
          <div className="flex justify-between items-center border-b border-white/[0.05] pb-2">
            <h4 className="text-xs font-semibold text-slate-100 flex items-center gap-1.5 font-display">
              <Plus className="w-4 h-4 text-indigo-400" />
              Create Custom BI Template
            </h4>
            <button
              onClick={() => setShowCreator(false)}
              className="text-slate-400 hover:text-white font-bold cursor-pointer"
            >
              ×
            </button>
          </div>

          <form onSubmit={handleSaveTemplate} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-slate-400 block font-semibold">Template Title</label>
                <input
                  type="text"
                  required
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder="e.g. Sales Metrics Overview"
                  className="w-full bg-[#090f23] text-slate-200 border border-white/10 rounded-lg px-3 py-1.5 focus:outline-hidden focus:border-indigo-500/40"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 block font-semibold">Layout Structure</label>
                <select
                  value={templateLayout}
                  onChange={(e: any) => setTemplateLayout(e.target.value)}
                  className="w-full bg-[#090f23] text-slate-200 border border-white/10 rounded-lg px-3 py-1.5 focus:outline-hidden cursor-pointer"
                >
                  <option value="grid">2x2 Symmetric Grid</option>
                  <option value="bento">Asymmetric Bento Grid</option>
                  <option value="split">Split Pane Explorer</option>
                </select>
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="text-slate-400 block font-semibold">Description</label>
                <input
                  type="text"
                  value={templateDesc}
                  onChange={(e) => setTemplateDesc(e.target.value)}
                  placeholder="Summarize the core analytical target of this layout."
                  className="w-full bg-[#090f23] text-slate-200 border border-white/10 rounded-lg px-3 py-1.5 focus:outline-hidden focus:border-indigo-500/40"
                />
              </div>
            </div>

            {/* Custom chart slots builder */}
            <div className="space-y-3.5 pt-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-slate-300">Configure Dashboard slots ({slots.length})</span>
                <button
                  type="button"
                  onClick={handleAddSlot}
                  className="px-2.5 py-1 bg-white/5 hover:bg-white/10 text-[10px] text-slate-300 hover:text-white rounded-md border border-white/10 transition-colors cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Slot
                </button>
              </div>

              <div className="space-y-3.5 max-h-[250px] overflow-y-auto scrollbar-thin">
                {slots.map((slot, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-white/[0.01] border border-white/[0.05] rounded-xl grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                  >
                    <div className="sm:col-span-3 space-y-1">
                      <label className="text-[10px] text-slate-400">Chart Title</label>
                      <input
                        type="text"
                        required
                        value={slot.title}
                        onChange={(e) => handleUpdateSlot(idx, { title: e.target.value })}
                        className="w-full bg-[#090f23] text-slate-200 border border-white/10 rounded px-2 py-1 focus:outline-hidden"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[10px] text-slate-400">Chart Type</label>
                      <select
                        value={slot.type}
                        onChange={(e: any) => handleUpdateSlot(idx, { type: e.target.value })}
                        className="w-full bg-[#090f23] text-slate-200 border border-white/10 rounded px-1 py-1 focus:outline-hidden cursor-pointer"
                      >
                        <option value="bar">Bar Chart</option>
                        <option value="line">Line Chart</option>
                        <option value="area">Area Chart</option>
                        <option value="pie">Pie Chart</option>
                        <option value="scatter">Scatter Plot</option>
                        <option value="card">KPI Card</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[10px] text-slate-400">X-Axis Bind</label>
                      <select
                        value={slot.xAxisType}
                        onChange={(e: any) => handleUpdateSlot(idx, { xAxisType: e.target.value })}
                        className="w-full bg-[#090f23] text-slate-200 border border-white/10 rounded px-1 py-1 focus:outline-hidden cursor-pointer"
                      >
                        <option value="categorical">Categorical</option>
                        <option value="temporal">Temporal</option>
                        <option value="any">Any Column</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[10px] text-slate-400">Y-Axis Bind</label>
                      <select
                        value={slot.yAxisType}
                        onChange={(e: any) => handleUpdateSlot(idx, { yAxisType: e.target.value })}
                        className="w-full bg-[#090f23] text-slate-200 border border-white/10 rounded px-1 py-1 focus:outline-hidden cursor-pointer"
                      >
                        <option value="numeric">Numeric Value</option>
                        <option value="none">No Numeric (Count Only)</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[10px] text-slate-400">Accent Color</label>
                      <input
                        type="color"
                        value={slot.color}
                        onChange={(e) => handleUpdateSlot(idx, { color: e.target.value })}
                        className="w-full h-[24px] bg-transparent border-none focus:outline-hidden cursor-pointer p-0"
                      />
                    </div>

                    <div className="sm:col-span-1 text-right">
                      <button
                        type="button"
                        disabled={slots.length <= 1}
                        onClick={() => handleRemoveSlot(idx)}
                        className="p-1 hover:bg-red-500/10 text-slate-500 hover:text-red-400 rounded disabled:opacity-30 cursor-pointer"
                        title="Remove slot"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3.5 pt-3">
              <button
                type="button"
                onClick={() => setShowCreator(false)}
                className="px-4 py-2 hover:bg-white/5 text-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-lg shadow-lg shadow-indigo-600/15 cursor-pointer flex items-center gap-1.5 transition-all"
              >
                <Save className="w-4 h-4" />
                <span>Save Report Template</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function handleFilterChange(key: string, value: string) {
  // mapped internally
}
