import React, { useState, useMemo } from "react";
import { Dataset } from "../types";
import { 
  calculateSMAForecast, 
  calculateDoubleExponentialSmoothing, 
  calculateARIMAForecast, 
  ForecastModelType, 
  ForecastPoint 
} from "../lib/forecasting";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { 
  TrendingUp, 
  Sliders, 
  Calendar, 
  ChevronRight, 
  FileText, 
  HelpCircle, 
  Sparkles, 
  Badge,
  Table,
  CheckCircle2
} from "lucide-react";

interface PredictiveForecasterProps {
  dataset: Dataset;
}

export default function PredictiveForecaster({ dataset }: PredictiveForecasterProps) {
  const numericColumns = useMemo(() => {
    return dataset.columns.filter((c) => c.type === "numeric").map((c) => c.name);
  }, [dataset.columns]);

  const temporalColumns = useMemo(() => {
    return dataset.columns.filter((c) => c.type === "temporal" || c.type === "categorical").map((c) => c.name);
  }, [dataset.columns]);

  // Forecasting parameters state
  const [targetColumn, setTargetColumn] = useState<string>(numericColumns[0] || "");
  const [timeColumn, setTimeColumn] = useState<string>(temporalColumns[0] || "");
  const [modelType, setModelType] = useState<ForecastModelType>("smoothing");
  const [horizon, setHorizon] = useState<number>(6);
  const [alpha, setAlpha] = useState<number>(0.4);
  const [beta, setBeta] = useState<number>(0.3);

  // Compile and aggregate historical series chronologically
  const historicalSeries = useMemo(() => {
    if (!targetColumn || !timeColumn) return [];

    // Group values by the time/index column to get clean historical aggregate sums
    const aggregates: Record<string, { sum: number; count: number }> = {};
    
    dataset.rows.forEach((row) => {
      const timeVal = String(row[timeColumn] !== undefined ? row[timeColumn] : "Unknown");
      const targetVal = Number(row[targetColumn]);
      if (isNaN(targetVal)) return;

      if (!aggregates[timeVal]) {
        aggregates[timeVal] = { sum: 0, count: 0 };
      }
      aggregates[timeVal].sum += targetVal;
      aggregates[timeVal].count += 1;
    });

    // Translate to chronological list
    const list = Object.entries(aggregates).map(([timeLabel, agg]) => ({
      name: timeLabel,
      value: Number((agg.sum / agg.count).toFixed(2)), // average aggregated value per period
    }));

    // If temporal column represents clear chronological codes, sort them if possible
    try {
      list.sort((a, b) => {
        // Simple string or date comparison
        const dateA = Date.parse(a.name);
        const dateB = Date.parse(b.name);
        if (!isNaN(dateA) && !isNaN(dateB)) return dateA - dateB;
        return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
      });
    } catch (e) {
      // safe fallback if sorting errors
    }

    return list;
  }, [dataset.rows, targetColumn, timeColumn]);

  // Calculate forecasts with selected mathematical model
  const forecastPoints = useMemo<ForecastPoint[]>(() => {
    if (historicalSeries.length === 0) return [];

    switch (modelType) {
      case "arima":
        return calculateARIMAForecast(historicalSeries, horizon);
      case "smoothing":
        return calculateDoubleExponentialSmoothing(historicalSeries, horizon, alpha, beta);
      case "sma":
        return calculateSMAForecast(historicalSeries, horizon);
      default:
        return calculateDoubleExponentialSmoothing(historicalSeries, horizon, alpha, beta);
    }
  }, [historicalSeries, modelType, horizon, alpha, beta]);

  // Get active forecast details (just future points)
  const futurePoints = useMemo(() => {
    return forecastPoints.filter((p) => p.forecast !== null);
  }, [forecastPoints]);

  return (
    <div className="space-y-6">
      {/* Parameters Header Panel */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs text-xs">
        
        {/* Core Controls */}
        <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">Target Metric (Y-Axis)</label>
            <select
              value={targetColumn}
              onChange={(e) => setTargetColumn(e.target.value)}
              className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-lg px-2.5 py-2 focus:outline-hidden focus:border-indigo-550 cursor-pointer font-sans"
            >
              {numericColumns.map((col) => (
                <option key={col} value={col}>{col.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">Timeline Dimension (X-Axis)</label>
            <select
              value={timeColumn}
              onChange={(e) => setTimeColumn(e.target.value)}
              className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-lg px-2.5 py-2 focus:outline-hidden focus:border-indigo-550 cursor-pointer font-sans"
            >
              {temporalColumns.map((col) => (
                <option key={col} value={col}>{col.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">Forecasting Model</label>
            <select
              value={modelType}
              onChange={(e: any) => setModelType(e.target.value)}
              className="w-full bg-slate-50 text-indigo-650 border border-slate-200 rounded-lg px-2.5 py-2 focus:outline-hidden focus:border-indigo-550 cursor-pointer font-sans font-semibold"
            >
              <option value="smoothing">Exponential Smoothing (Holt's Linear)</option>
              <option value="arima">AutoRegressive AR(1) (ARIMA)</option>
              <option value="sma">Simple Moving Average (SMA)</option>
            </select>
          </div>
        </div>

        {/* Hyperparameters Controls */}
        <div className="md:col-span-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">Horizon Periods</label>
            <select
              value={horizon}
              onChange={(e) => setHorizon(Number(e.target.value))}
              className="w-full bg-slate-50 text-slate-800 border border-slate-200 rounded-lg px-2.5 py-2 focus:outline-hidden focus:border-indigo-550 cursor-pointer font-sans"
            >
              <option value={3}>Next 3 Periods</option>
              <option value={6}>Next 6 Periods</option>
              <option value={12}>Next 12 Periods</option>
              <option value={18}>Next 18 Periods</option>
            </select>
          </div>

          {modelType === "smoothing" && (
            <div className="space-y-1">
              <label className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">Smoothing alpha / beta</label>
              <div className="flex gap-1.5 items-center">
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="0.9"
                  value={alpha}
                  onChange={(e) => setAlpha(Math.max(0.1, Math.min(0.9, Number(e.target.value))))}
                  className="w-1/2 bg-slate-50 text-slate-850 border border-slate-200 rounded px-1.5 py-1.5 text-center focus:outline-hidden"
                  title="Alpha (Level Smoothing)"
                />
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="0.9"
                  value={beta}
                  onChange={(e) => setBeta(Math.max(0.1, Math.min(0.9, Number(e.target.value))))}
                  className="w-1/2 bg-slate-50 text-slate-850 border border-slate-200 rounded px-1.5 py-1.5 text-center focus:outline-hidden"
                  title="Beta (Trend Smoothing)"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {historicalSeries.length < 3 ? (
        <div className="p-8 text-center bg-white border border-slate-200 rounded-2xl text-slate-600 text-xs space-y-2 shadow-xs">
          <Calendar className="w-8 h-8 mx-auto text-slate-400 animate-pulse" />
          <h4 className="text-xs font-semibold text-slate-700">Insufficient Chronological History</h4>
          <p className="max-w-xs mx-auto text-[10px] text-slate-500">
            This predictive model requires at least 3 distinct timeline points (periods) in the dataset to calculate trend levels and auto-regressive error metrics.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
          
          {/* Chart Visualization Frame */}
          <div className="lg:col-span-8 p-4 bg-white border border-slate-200 rounded-2xl space-y-4 shadow-xs">
            <div className="flex justify-between items-center">
              <div className="space-y-0.5">
                <h4 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5 font-display">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                  Time-Series Trend Projection
                </h4>
                <p className="text-[10px] text-slate-500">
                  Solid Line represents Historicals. Dashed Line with Shaded Band is the Forecast with 95% Confidence Bounds.
                </p>
              </div>

              <div className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] font-mono px-2 py-0.5 rounded font-semibold uppercase flex items-center gap-1">
                <Sparkles className="w-3 h-3 animate-pulse text-emerald-600" /> AI Modeling Active
              </div>
            </div>

            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={forecastPoints} margin={{ top: 15, right: 10, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.04)" />
                  <XAxis 
                    dataKey="name" 
                    stroke="#64748b" 
                    fontSize={9} 
                    tickLine={false}
                    axisLine={false}
                    dy={5}
                  />
                  <YAxis 
                    stroke="#64748b" 
                    fontSize={9} 
                    tickLine={false}
                    axisLine={false}
                    dx={-5}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload as ForecastPoint;
                        const isFuture = data.forecast !== null;
                        return (
                          <div className="bg-white border border-slate-200 p-3 rounded-lg text-[10px] text-slate-700 shadow-xl space-y-1 min-w-[140px]">
                            <p className="font-semibold text-slate-900 font-mono border-b border-slate-100 pb-1 mb-1">
                              Period: {data.name}
                            </p>
                            {!isFuture ? (
                              <p className="text-indigo-650">
                                Actual: <span className="font-bold text-slate-800 font-mono">{data.historical?.toLocaleString()}</span>
                              </p>
                            ) : (
                              <div className="space-y-0.5">
                                <p className="text-emerald-600 font-semibold">
                                  Forecast: <span className="font-bold text-slate-800 font-mono">{data.forecast?.toLocaleString()}</span>
                                </p>
                                <p className="text-slate-500">
                                  95% CI: <span className="font-mono text-slate-600">[{data.lowerBound?.toLocaleString()} to {data.upperBound?.toLocaleString()}]</span>
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend 
                    verticalAlign="top" 
                    height={30} 
                    iconSize={10} 
                    iconType="circle"
                    wrapperStyle={{ fontSize: '9px', fontFamily: 'monospace' }}
                  />
                  
                  {/* Shaded Confidence Band */}
                  <Area
                    name="95% Confidence Band"
                    type="monotone"
                    dataKey="upperBound"
                    stroke="none"
                    fill="#6366f1"
                    fillOpacity={0.12}
                    activeDot={false}
                  />
                  {/* Trick to shade interval between lowerBound and upperBound */}
                  <Area
                    name="CI Interval Base"
                    type="monotone"
                    dataKey="lowerBound"
                    stroke="none"
                    fill="#ffffff"
                    fillOpacity={1}
                    activeDot={false}
                    legendType="none"
                  />
                  
                  {/* Historical Line */}
                  <Line
                    name="Historical Sums"
                    type="monotone"
                    dataKey="historical"
                    stroke="#6366f1"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: "#ffffff", strokeWidth: 1.5 }}
                    activeDot={{ r: 5 }}
                    connectNulls
                  />
                  
                  {/* Forecast Line */}
                  <Line
                    name="AI Projected Trend"
                    type="monotone"
                    dataKey="forecast"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    strokeDasharray="5 5"
                    dot={{ r: 3.5, fill: "#ffffff", strokeWidth: 2 }}
                    activeDot={{ r: 5 }}
                    connectNulls
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Right Column: Forecast Metrics Table */}
          <div className="lg:col-span-4 space-y-4">
            
            {/* Model Summary card */}
            <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-xs">
              <h5 className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Model Specifications</h5>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Model Fitted</span>
                  <span className="font-semibold text-slate-800 font-mono capitalize">{modelType}</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Historical Samples</span>
                  <span className="font-semibold text-slate-800 font-mono">{historicalSeries.length} points</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Confidence Threshold</span>
                  <span className="font-semibold text-emerald-600 font-mono">95% (Two-Sided)</span>
                </div>
              </div>
            </div>

            {/* Tabular forecasts list */}
            <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-xs">
              <div className="flex items-center gap-1.5">
                <Table className="w-4 h-4 text-indigo-650" />
                <h5 className="text-xs font-semibold text-slate-800 font-display">Forecast Data Outputs</h5>
              </div>

              <div className="max-h-[190px] overflow-y-auto border border-slate-200 rounded-lg bg-slate-50/50">
                <table className="w-full text-[10px] text-slate-700 text-left">
                  <thead className="bg-slate-100 text-slate-500 font-mono uppercase tracking-wider sticky top-0 border-b border-slate-200">
                    <tr>
                      <th className="px-2.5 py-1.5">Period</th>
                      <th className="px-2.5 py-1.5 text-right">Projected</th>
                      <th className="px-2.5 py-1.5 text-right">Interval (95%)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150 font-mono">
                    {futurePoints.map((pt, idx) => (
                      <tr key={idx} className="hover:bg-slate-100/60">
                        <td className="px-2.5 py-1.5 text-slate-700 font-semibold">{pt.name}</td>
                        <td className="px-2.5 py-1.5 text-right font-bold text-emerald-600">
                          {pt.forecast?.toLocaleString()}
                        </td>
                        <td className="px-2.5 py-1.5 text-right text-slate-500 text-[9px]">
                          [{pt.lowerBound?.toLocaleString()} - {pt.upperBound?.toLocaleString()}]
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
