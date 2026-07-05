import React, { useState, useEffect } from "react";
import { Brain, Sparkles, Loader2, Cpu, BarChart2, CheckCircle2 } from "lucide-react";

interface AILoaderProps {
  datasetName: string;
  rowCount: number;
}

export default function AILoader({ datasetName, rowCount }: AILoaderProps) {
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    { title: "Parsing Tabular Schema", desc: "Analyzing columns, data types, and null configurations." },
    { title: "Extracting Statistical Bounds", desc: "Computing min/max, unique category counts, and mathematical medians." },
    { title: "Querying Gemini Structured Engine", desc: "Sending context payloads to formulate optimum visual pivots." },
    { title: "Formulating BI Blueprints", desc: "Designing charts, interactive slicer configurations, and trend narratives." },
  ];

  useEffect(() => {
    // Progress increment timer
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 98) return 98; // Hold just before completion
        return prev + Math.floor(Math.random() * 8) + 4;
      });
    }, 250);

    // Step progression timer
    const stepInterval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev >= steps.length - 1) return steps.length - 1;
        return prev + 1;
      });
    }, 1200);

    return () => {
      clearInterval(progressInterval);
      clearInterval(stepInterval);
    };
  }, [steps.length]);

  return (
    <div className="w-full max-w-2xl mx-auto py-16 px-6 bg-white border border-slate-200 rounded-3xl relative overflow-hidden shadow-lg flex flex-col items-center text-center space-y-8 animate-fade-in">
      {/* Decorative Top Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[300px] h-[150px] bg-indigo-500/5 rounded-full blur-[40px] pointer-events-none"></div>

      {/* Pulsing AI Brain Centerpiece */}
      <div className="relative">
        <div className="absolute inset-0 bg-indigo-500/10 rounded-full blur-xl animate-pulse"></div>
        <div className="relative p-6 bg-indigo-50 border border-indigo-100 rounded-2xl shadow-xs flex items-center justify-center">
          <Brain className="w-10 h-10 text-indigo-600 animate-pulse" />
          <div className="absolute -top-1 -right-1 p-1 bg-emerald-50 border border-emerald-150 rounded-lg">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600 animate-bounce" />
          </div>
        </div>
      </div>

      {/* Main text and titles */}
      <div className="space-y-2 max-w-md">
        <h3 className="text-base font-bold tracking-tight text-slate-800 flex items-center justify-center gap-2 font-display">
          <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />
          Generating AI Dashboard
        </h3>
        <p className="text-xs text-slate-500">
          Synthesizing structured BI visualization models for <span className="text-indigo-600 font-mono font-medium">{datasetName}</span> ({rowCount} rows)
        </p>
      </div>

      {/* Modern High-contrast Progress Bar */}
      <div className="w-full max-w-md space-y-2">
        <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
          <span>PIPELINE ACTIVITY</span>
          <span className="text-indigo-650 font-bold">{progress}%</span>
        </div>
        <div className="w-full h-2 bg-slate-100 rounded-full border border-slate-200 overflow-hidden p-[1px]">
          <div 
            className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      </div>

      {/* Step by Step Real-time Checklist */}
      <div className="w-full max-w-md border-t border-slate-200 pt-6 space-y-3.5 text-left">
        {steps.map((step, idx) => {
          const isDone = idx < currentStep;
          const isActive = idx === currentStep;
          
          return (
            <div 
              key={step.title} 
              className={`flex items-start gap-3.5 transition-all duration-500 ${
                isDone ? "opacity-100" : isActive ? "opacity-100 scale-[1.01]" : "opacity-40"
              }`}
            >
              <div className="shrink-0 mt-0.5">
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                ) : isActive ? (
                  <Cpu className="w-4 h-4 text-indigo-600 animate-spin" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-slate-300 flex items-center justify-center text-[9px] font-mono text-slate-400">
                    {idx + 1}
                  </div>
                )}
              </div>
              
              <div className="space-y-0.5">
                <span className={`text-xs font-semibold block ${isActive ? "text-indigo-650" : isDone ? "text-slate-800" : "text-slate-500"}`}>
                  {step.title}
                </span>
                <p className="text-[10px] text-slate-500 leading-relaxed">{step.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Safety Notice Footer */}
      <div className="text-[10px] text-slate-400 italic max-w-xs leading-normal">
        * Rest assured, processing runs server-side on our fast Gemini engine. This will finish in just a brief moment.
      </div>
    </div>
  );
}
