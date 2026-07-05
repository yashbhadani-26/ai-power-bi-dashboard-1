import React, { useState, useRef } from "react";
import { Dataset } from "../types";
import { parseCSV, parseJSON } from "../lib/csvParser";
import { UploadCloud, FileSpreadsheet, RefreshCw, BarChart2, Info, Check } from "lucide-react";

interface DatasetUploaderProps {
  onDatasetLoaded: (dataset: Dataset) => void;
  isLoading: boolean;
  onAnalyzeTrigger: (dataset: Dataset) => void;
}

// Preloaded beautiful business datasets
const MOCK_DATASETS = [
  {
    name: "Global_SaaS_Sales_Q2.csv",
    description: "SaaS revenue transactions with columns for Region, Product Segment, Customer Tier, Deal Value, and Discount Rate.",
    data: `Transaction_ID,Date,Region,Product_Segment,Customer_Tier,Deal_Value,Discount_Rate,Is_Renewal
TX-1001,2026-04-01,North America,Enterprise Security,Enterprise,12000,0.15,true
TX-1002,2026-04-03,Europe,Cloud Infrastructure,Mid-Market,8500,0.05,false
TX-1003,2026-04-05,Asia Pacific,Collaboration Tools,SMB,2500,0.00,true
TX-1004,2026-04-09,North America,Data Analytics,Enterprise,22000,0.20,false
TX-1005,2026-04-12,Europe,Enterprise Security,SMB,1400,0.00,true
TX-1006,2026-04-15,North America,Collaboration Tools,Mid-Market,6800,0.10,true
TX-1007,2026-04-20,Asia Pacific,Cloud Infrastructure,Enterprise,15000,0.12,false
TX-1008,2026-04-24,North America,Enterprise Security,Enterprise,11000,0.00,true
TX-1009,2026-05-02,Europe,Data Analytics,Mid-Market,9400,0.08,true
TX-1010,2026-05-05,Asia Pacific,Collaboration Tools,SMB,3100,0.05,false
TX-1011,2026-05-12,North America,Cloud Infrastructure,Enterprise,24500,0.15,true
TX-1012,2026-05-18,Europe,Enterprise Security,Mid-Market,7200,0.10,false
TX-1013,2026-05-24,North America,Collaboration Tools,SMB,1950,0.00,true
TX-1014,2026-06-01,Asia Pacific,Data Analytics,Mid-Market,8900,0.05,true
TX-1015,2026-06-10,Europe,Cloud Infrastructure,Enterprise,18500,0.18,false
TX-1016,2026-06-15,North America,Enterprise Security,SMB,3400,0.00,true
TX-1017,2026-06-21,Asia Pacific,Collaboration Tools,Enterprise,10500,0.10,false
TX-1018,2026-06-25,North America,Data Analytics,Enterprise,31000,0.25,true
TX-1019,2026-06-28,Europe,Enterprise Security,Mid-Market,6500,0.05,true
TX-1020,2026-06-30,North America,Cloud Infrastructure,SMB,4200,0.00,false`
  },
  {
    name: "Web_Traffic_&_Engagement.json",
    description: "Daily traffic parameters tracking Pageviews, Bounce Rate, Social Referrals, Conversion Count, and Device Groupings.",
    data: `[
  {"Date":"2026-06-01","Source":"Google Search","Pageviews":1420,"Bounce_Rate":0.42,"Conversions":48,"Avg_Duration":184,"Device":"Desktop"},
  {"Date":"2026-06-02","Source":"Google Search","Pageviews":1510,"Bounce_Rate":0.40,"Conversions":52,"Avg_Duration":191,"Device":"Desktop"},
  {"Date":"2026-06-03","Source":"Social Media","Pageviews":890,"Bounce_Rate":0.65,"Conversions":14,"Avg_Duration":92,"Device":"Mobile"},
  {"Date":"2026-06-04","Source":"Direct Traffic","Pageviews":620,"Bounce_Rate":0.31,"Conversions":38,"Avg_Duration":245,"Device":"Desktop"},
  {"Date":"2026-06-05","Source":"Newsletter","Pageviews":1250,"Bounce_Rate":0.28,"Conversions":92,"Avg_Duration":310,"Device":"Desktop"},
  {"Date":"2026-06-06","Source":"Google Search","Pageviews":1380,"Bounce_Rate":0.45,"Conversions":41,"Avg_Duration":175,"Device":"Tablet"},
  {"Date":"2026-06-07","Source":"Social Media","Pageviews":1150,"Bounce_Rate":0.58,"Conversions":22,"Avg_Duration":115,"Device":"Mobile"},
  {"Date":"2026-06-08","Source":"Google Search","Pageviews":1640,"Bounce_Rate":0.38,"Conversions":61,"Avg_Duration":202,"Device":"Desktop"},
  {"Date":"2026-06-09","Source":"Direct Traffic","Pageviews":680,"Bounce_Rate":0.34,"Conversions":42,"Avg_Duration":228,"Device":"Desktop"},
  {"Date":"2026-06-10","Source":"Newsletter","Pageviews":1100,"Bounce_Rate":0.30,"Conversions":81,"Avg_Duration":295,"Device":"Mobile"},
  {"Date":"2026-06-11","Source":"Google Search","Pageviews":1580,"Bounce_Rate":0.41,"Conversions":55,"Avg_Duration":188,"Device":"Desktop"},
  {"Date":"2026-06-12","Source":"Social Media","Pageviews":950,"Bounce_Rate":0.62,"Conversions":18,"Avg_Duration":98,"Device":"Mobile"},
  {"Date":"2026-06-13","Source":"Direct Traffic","Pageviews":710,"Bounce_Rate":0.32,"Conversions":44,"Avg_Duration":240,"Device":"Desktop"},
  {"Date":"2026-06-14","Source":"Newsletter","Pageviews":1300,"Bounce_Rate":0.27,"Conversions":104,"Avg_Duration":325,"Device":"Desktop"},
  {"Date":"2026-06-15","Source":"Google Search","Pageviews":1710,"Bounce_Rate":0.37,"Conversions":68,"Avg_Duration":210,"Device":"Desktop"}
]`
  }
];

export default function DatasetUploader({ onDatasetLoaded, isLoading, onAnalyzeTrigger }: DatasetUploaderProps) {
  const [dragActive, setDragActive] = useState(false);
  const [uploadedDataset, setUploadedDataset] = useState<Dataset | null>(null);
  const [error, setError] = useState<string>("");
  const [rowCount, setRowCount] = useState<number>(10000);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = async (file: File) => {
    setError("");
    const name = file.name;
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        let parsed: Dataset;
        if (name.endsWith(".json")) {
          parsed = parseJSON(text, name);
        } else if (name.endsWith(".csv") || name.endsWith(".txt")) {
          parsed = parseCSV(text, name);
        } else {
          throw new Error("Unsupported format. Please upload .csv, .json or .txt files.");
        }
        setUploadedDataset(parsed);
        onDatasetLoaded(parsed);
      } catch (err: any) {
        console.error(err);
        setError(err.message || "Failed to parse file. Ensure it contains tabular data.");
      }
    };

    reader.onerror = () => {
      setError("Failed to read file.");
    };

    reader.readAsText(file);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await processFile(e.target.files[0]);
    }
  };

  const handleMockDatasetSelect = (mock: typeof MOCK_DATASETS[0]) => {
    setError("");
    try {
      let parsed: Dataset;
      if (mock.name.endsWith(".json")) {
        parsed = parseJSON(mock.data, mock.name);
      } else {
        parsed = parseCSV(mock.data, mock.name);
      }
      setUploadedDataset(parsed);
      onDatasetLoaded(parsed);
    } catch (err: any) {
      setError("Failed to load mock dataset: " + err.message);
    }
  };

  const generateSyntheticDataset = (type: 'ecommerce' | 'health' | 'bugs' | 'retail', count: number) => {
    setError("");
    let csv = '';
    let filename = '';
    
    if (type === 'ecommerce') {
      filename = `Ecommerce_Sales_Performance_${count}_rows.csv`;
      csv += "Order_ID,Date,Category,Customer_Segment,Units_Sold,Price,Revenue,Discount_Percent,Is_Refunded\n";
      
      const categories = ["Electronics", "Apparel", "Home Office", "Health & Beauty"];
      const segments = ["Enterprise", "SMB", "Consumer", "Education"];
      
      for (let i = 0; i < count; i++) {
        const orderId = `ORD-${1000 + i}`;
        const d = new Date(2026, 4, 1);
        d.setDate(d.getDate() + Math.floor(Math.random() * 60));
        const dateStr = d.toISOString().split('T')[0];
        
        const category = categories[Math.floor(Math.random() * categories.length)];
        const segment = segments[Math.floor(Math.random() * segments.length)];
        const units = Math.floor(Math.random() * 8) + 1;
        
        let price = 15;
        if (category === "Electronics") price = Math.floor(Math.random() * 800) + 150;
        else if (category === "Apparel") price = Math.floor(Math.random() * 80) + 25;
        else if (category === "Home Office") price = Math.floor(Math.random() * 250) + 40;
        else price = Math.floor(Math.random() * 50) + 15;
        
        const revenue = units * price;
        const discount = Math.random() < 0.4 ? Math.floor(Math.random() * 20) + 5 : 0;
        const refunded = Math.random() < 0.05 ? "true" : "false";
        
        csv += `${orderId},${dateStr},${category},${segment},${units},${price},${revenue},${discount},${refunded}\n`;
      }
    } else if (type === 'health') {
      filename = `Fitness_Smartwatch_Logs_${count}_rows.csv`;
      csv += "Log_ID,Date,Workout_Type,Duration_Minutes,Calories_Burned,Avg_Heart_Rate,Sleep_Hours,Water_Intake_ML,Is_Active\n";
      
      const workouts = ["Yoga", "HIIT Cardio", "Strength", "Running", "Swimming", "Rest Day"];
      
      for (let i = 0; i < count; i++) {
        const logId = `LOG-${2000 + i}`;
        const d = new Date(2026, 5, 1);
        d.setDate(d.getDate() + Math.floor(Math.random() * 30));
        const dateStr = d.toISOString().split('T')[0];
        
        const workout = workouts[Math.floor(Math.random() * workouts.length)];
        let duration = 0;
        let calories = 0;
        let heartRate = 65;
        let active = "false";
        
        if (workout !== "Rest Day") {
          duration = Math.floor(Math.random() * 60) + 25;
          calories = duration * (Math.floor(Math.random() * 6) + 6);
          heartRate = Math.floor(Math.random() * 40) + 120;
          active = "true";
        } else {
          duration = 0;
          calories = Math.floor(Math.random() * 50) + 20;
          heartRate = Math.floor(Math.random() * 15) + 60;
        }
        
        const sleep = Number((Math.random() * 3 + 5.5).toFixed(1));
        const water = Math.floor(Math.random() * 2000) + 1200;
        
        csv += `${logId},${dateStr},${workout},${duration},${calories},${heartRate},${sleep},${water},${active}\n`;
      }
    } else if (type === 'bugs') {
      filename = `Engineering_Bugs_Tracker_${count}_rows.csv`;
      csv += "Bug_ID,Date_Reported,Priority,Status,Module,Days_Open,Severity,Resolution_Time_Hrs\n";
      
      const priorities = ["Low", "Medium", "High", "Critical"];
      const statuses = ["Backlog", "In Progress", "Code Review", "QA Testing", "Resolved"];
      const modules = ["Authentication", "Billing", "Analytics Engine", "User Profile", "Mobile App UI"];
      const severities = ["Minor", "Major", "Blocker"];
      
      for (let i = 0; i < count; i++) {
        const bugId = `BUG-${4500 + i}`;
        const d = new Date(2026, 4, 1);
        d.setDate(d.getDate() + Math.floor(Math.random() * 60));
        const dateStr = d.toISOString().split('T')[0];
        
        const priority = priorities[Math.floor(Math.random() * priorities.length)];
        const status = statuses[Math.floor(Math.random() * statuses.length)];
        const module = modules[Math.floor(Math.random() * modules.length)];
        const severity = severities[Math.floor(Math.random() * severities.length)];
        const daysOpen = status === "Resolved" ? Math.floor(Math.random() * 3) : Math.floor(Math.random() * 20) + 1;
        const resolutionTime = status === "Resolved" ? Math.floor(Math.random() * 48) + 2 : 0;
        
        csv += `${bugId},${dateStr},${priority},${status},${module},${daysOpen},${severity},${resolutionTime}\n`;
      }
    } else {
      filename = `Retail_Customer_Experience_${count}_rows.csv`;
      csv += "Response_ID,Date,Store_Location,Age_Group,Visit_Frequency,NPS_Score,Satisfaction_Rating,Loyalty_Member,Spend\n";
      
      const locations = ["New York", "London", "Tokyo", "Paris", "Sydney", "Berlin"];
      const ageGroups = ["18-24", "25-34", "35-50", "50+"];
      const frequencies = ["Daily", "Weekly", "Monthly", "First-time"];
      const loyalty = ["true", "false"];
      
      for (let i = 0; i < count; i++) {
        const resId = `RES-${7000 + i}`;
        const d = new Date(2026, 5, 1);
        d.setDate(d.getDate() + Math.floor(Math.random() * 30));
        const dateStr = d.toISOString().split('T')[0];
        
        const location = locations[Math.floor(Math.random() * locations.length)];
        const age = ageGroups[Math.floor(Math.random() * ageGroups.length)];
        const freq = frequencies[Math.floor(Math.random() * frequencies.length)];
        const member = loyalty[Math.random() < 0.35 ? 0 : 1];
        
        const nps = Math.floor(Math.random() * 6) + 5; // 5 to 10
        let rating = 3;
        if (nps >= 9) rating = Math.random() < 0.2 ? 4 : 5;
        else if (nps >= 7) rating = Math.random() < 0.3 ? 3 : 4;
        else rating = Math.floor(Math.random() * 3) + 1;
        
        const spend = Math.floor(Math.random() * 180) + 15;
        
        csv += `${resId},${dateStr},${location},${age},${freq},${nps},${rating},${member},${spend}\n`;
      }
    }
    
    try {
      const parsed = parseCSV(csv, filename);
      setUploadedDataset(parsed);
      onDatasetLoaded(parsed);
    } catch (err: any) {
      setError("Failed to generate dataset: " + err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Upload Box */}
      <div
        id="uploader-drop-zone"
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative group cursor-pointer border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300 flex flex-col items-center justify-center min-h-[220px] ${
          dragActive
            ? "border-indigo-600 bg-indigo-50/50 shadow-sm"
            : "border-slate-200 bg-white hover:border-indigo-400 hover:bg-slate-50/50"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.json,.txt"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100 mb-4 group-hover:scale-105 transition-transform duration-300 shadow-xs">
          <UploadCloud className="w-8 h-8 text-indigo-600" />
        </div>

        <h3 className="text-base font-semibold text-slate-800 mb-1">
          Drag and Drop Corporate Datasets
        </h3>
        <p className="text-xs text-slate-500 max-w-sm mb-4">
          Support CSV or structured JSON files. We run professional AI-driven schema recognition.
        </p>
        <button
          type="button"
          className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg transition-all pointer-events-none shadow-xs"
        >
          Select File from Local
        </button>
      </div>

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-100 rounded-xl text-xs text-red-800 flex items-start gap-2.5">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Synthetic Data Generator Factory */}
      <div className="space-y-4 p-5 rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 flex items-center gap-1.5 font-display">
              <RefreshCw className="w-3.5 h-3.5" />
              Synthetic Data Laboratory
            </h4>
            <p className="text-[11px] text-slate-500">Instantly generate high-fidelity, clean corporate datasets with configurable row dimensions.</p>
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-500 font-medium">Dataset Volume:</span>
            <select
              value={rowCount}
              onChange={(e) => setRowCount(Number(e.target.value))}
              className="glass-input rounded-lg text-xs text-slate-800 px-2 py-1 focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="50">50 Rows (Quick)</option>
              <option value="100">100 Rows (Optimal)</option>
              <option value="250">250 Rows (Large)</option>
              <option value="1000">1,000 Rows (Very Large)</option>
              <option value="5000">5,000 Rows (Super Volume)</option>
              <option value="10000">10,000 Rows (Massive/Max)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => generateSyntheticDataset('ecommerce', rowCount)}
            className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-indigo-500 rounded-xl text-left transition-all space-y-1 group cursor-pointer"
          >
            <div className="text-xs font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors">🛒 E-Commerce & Store Sales</div>
            <p className="text-[10px] text-slate-500 leading-relaxed">Transactions tracking segments, categories, revenue, price, units, refunds.</p>
          </button>

          <button
            type="button"
            onClick={() => generateSyntheticDataset('health', rowCount)}
            className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-emerald-500 rounded-xl text-left transition-all space-y-1 group cursor-pointer"
          >
            <div className="text-xs font-semibold text-slate-800 group-hover:text-emerald-600 transition-colors">🏃 Smartwatch & Fitness Logs</div>
            <p className="text-[10px] text-slate-500 leading-relaxed">Daily metrics mapping workout types, calories, heart rates, sleep, water.</p>
          </button>

          <button
            type="button"
            onClick={() => generateSyntheticDataset('bugs', rowCount)}
            className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-amber-500 rounded-xl text-left transition-all space-y-1 group cursor-pointer"
          >
            <div className="text-xs font-semibold text-slate-800 group-hover:text-amber-600 transition-colors">🐛 Engineering Issues & Bugs</div>
            <p className="text-[10px] text-slate-500 leading-relaxed">Bug metrics tracking priority, status, open days, modules, severities.</p>
          </button>

          <button
            type="button"
            onClick={() => generateSyntheticDataset('retail', rowCount)}
            className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-purple-500 rounded-xl text-left transition-all space-y-1 group cursor-pointer"
          >
            <div className="text-xs font-semibold text-slate-800 group-hover:text-purple-600 transition-colors">📊 Customer sentiment & NPS</div>
            <p className="text-[10px] text-slate-500 leading-relaxed">Surveys measuring NPS feedback, loyalty levels, spends, store location.</p>
          </button>
        </div>
      </div>

      {/* Mock Datasets Preloaded */}
      <div className="space-y-3">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Or Quick Start with Preloaded Enterprise Data
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MOCK_DATASETS.map((mock) => (
            <button
              key={mock.name}
              type="button"
              onClick={() => handleMockDatasetSelect(mock)}
              className={`p-4 text-left border rounded-xl transition-all text-slate-700 flex items-start gap-3.5 group cursor-pointer ${
                uploadedDataset?.name === mock.name
                  ? "border-indigo-500 bg-indigo-50 shadow-xs text-indigo-900"
                  : "border-slate-200 bg-white hover:bg-slate-50/50 hover:border-slate-300"
              }`}
            >
              <div className="p-2.5 bg-indigo-50 rounded-lg border border-indigo-100 text-indigo-600 shrink-0 shadow-xs">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div className="space-y-1 overflow-hidden">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-800 truncate group-hover:text-indigo-600 transition-colors">
                    {mock.name}
                  </span>
                  {uploadedDataset?.name === mock.name && (
                    <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2">
                  {mock.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Dataset Preview & Schema Table */}
      {uploadedDataset && (
        <div className="glass-panel rounded-2xl p-5 space-y-4 animate-fade-in bg-white border border-slate-200 shadow-xs">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-150 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-semibold text-slate-800 font-display">
                  {uploadedDataset.name}
                </h4>
                <span className="text-[10px] bg-indigo-50 text-indigo-600 font-medium px-2 py-0.5 rounded-full border border-indigo-150">
                  Tabular OK
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Parsed {uploadedDataset.rows.length} rows with {uploadedDataset.columns.length} features.
              </p>
            </div>

            <button
              onClick={() => onAnalyzeTrigger(uploadedDataset)}
              disabled={isLoading}
              className="w-full sm:w-auto flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-150 border border-indigo-700 text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-all cursor-pointer shadow-xs"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  AI Modeling...
                </>
              ) : (
                <>
                  <BarChart2 className="w-4 h-4" />
                  Generate AI Dashboard
                </>
              )}
            </button>
          </div>

          {/* Columns list metadata summary */}
          <div className="space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Detected Schema & Data Types
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {uploadedDataset.columns.map((col) => (
                <div
                  key={col.name}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1 shadow-xs"
                >
                  <p className="text-xs font-semibold text-slate-700 truncate">{col.name}</p>
                  <div className="flex justify-between items-center text-[10px] text-slate-500">
                    <span className="capitalize">{col.type}</span>
                    <span>Unique: {col.stats?.uniqueCount ?? "N/A"}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mini Raw Data Preview Table */}
          <div className="space-y-2 pt-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Data Preview (First 5 Rows)
            </span>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white max-h-48 overflow-y-auto shadow-inner">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium select-none sticky top-0 backdrop-blur-md">
                    {uploadedDataset.headers.map((h) => (
                      <th key={h} className="p-2.5 whitespace-nowrap font-medium text-[11px]">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150">
                  {uploadedDataset.rows.slice(0, 5).map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 text-slate-700">
                      {uploadedDataset.headers.map((h) => (
                        <td key={h} className="p-2.5 truncate max-w-[200px] text-[11px] font-mono">
                          {row[h] === true ? "True" : row[h] === false ? "False" : String(row[h])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
