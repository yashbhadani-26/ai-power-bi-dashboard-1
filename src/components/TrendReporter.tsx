import React from "react";
import { AutomatedTrendReport } from "../types";
import { Sparkles, TrendingUp, Compass, ArrowRight, ClipboardCopy, Check } from "lucide-react";

interface TrendReporterProps {
  report: AutomatedTrendReport | null;
}

export default function TrendReporter({ report }: TrendReporterProps) {
  const [copied, setCopied] = React.useState(false);

  if (!report) {
    return (
      <div className="p-6 bg-white border border-slate-200 rounded-2xl text-center space-y-2 shadow-xs">
        <Sparkles className="w-6 h-6 mx-auto text-slate-550 animate-pulse" />
        <p className="text-xs text-slate-500">Run AI Analysis to see the Automated Trend Briefing</p>
      </div>
    );
  }

  const handleCopy = () => {
    const fullText = `
EXECUTIVE NARRATIVE SUMMARY:
${report.summary}

DETAILED METRIC ANALYSIS:
${report.detailedAnalysis}

KEY ACTION ITEMS:
${report.keyTakeaways.map((item, idx) => `${idx + 1}. ${item}`).join('\n')}

PROJECTED STRATEGIC OUTLOOK:
${report.projectedOutlook}
    `;
    navigator.clipboard.writeText(fullText.trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 relative overflow-hidden group shadow-xs">
      
      {/* Absolute Glow */}
      <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none"></div>
      
      {/* Title */}
      <div className="flex justify-between items-center border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-50 rounded-lg border border-indigo-150 text-indigo-600">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-800 flex items-center gap-2 font-display">
              Automated Narrative Briefing
            </h4>
            <p className="text-[10px] text-slate-550">Generative insights summarizing core statistical trends</p>
          </div>
        </div>

        <button
          onClick={handleCopy}
          className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-800 border border-slate-200 rounded-lg transition-all flex items-center gap-1.5 text-[10px] font-medium cursor-pointer"
          title="Copy full report to clipboard"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-green-600" />
              Copied!
            </>
          ) : (
            <>
              <ClipboardCopy className="w-3.5 h-3.5" />
              Copy Briefing
            </>
          )}
        </button>
      </div>

      {/* Sections */}
      <div className="space-y-5">
        
        {/* Executive Summary */}
        <div className="space-y-1.5">
          <h5 className="text-[11px] font-semibold uppercase tracking-wider text-indigo-650 flex items-center gap-1.5 font-display">
            <TrendingUp className="w-3.5 h-3.5 text-indigo-650" />
            Executive Summary
          </h5>
          <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-4 border border-slate-200 rounded-xl font-sans">
            {report.summary}
          </p>
        </div>

        {/* Detailed Insights */}
        <div className="space-y-1.5">
          <h5 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 font-display">
            Deep Metric Analysis
          </h5>
          <p className="text-xs text-slate-600 leading-relaxed font-sans">
            {report.detailedAnalysis}
          </p>
        </div>

        {/* Takeaways List */}
        <div className="space-y-2.5 border-t border-slate-200 pt-4">
          <h5 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 font-display">
            Key Operational Takeaways
          </h5>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {report.keyTakeaways.map((takeaway, idx) => (
              <div
                key={idx}
                className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex gap-2.5 hover:border-indigo-400 transition-all hover:bg-slate-100"
              >
                <div className="w-5 h-5 rounded-full bg-indigo-100 border border-indigo-200 flex items-center justify-center shrink-0">
                  <span className="text-[10px] font-mono font-bold text-indigo-650">{idx + 1}</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-sans">{takeaway}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Future Projection */}
        <div className="p-4 bg-indigo-50 border border-indigo-150 rounded-xl space-y-1.5 mt-2">
          <h5 className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700 flex items-center gap-1.5 font-display">
            <Compass className="w-3.5 h-3.5" />
            Projected Strategic Outlook
          </h5>
          <p className="text-xs text-indigo-900 leading-relaxed font-sans">
            {report.projectedOutlook}
          </p>
        </div>

      </div>
    </div>
  );
}
