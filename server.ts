import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, Schema } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase payload limit for dataset transfers
app.use(express.json({ limit: "50mb" }));

// Initialize Google Gen AI client lazily
let ai: GoogleGenAI | null = null;
function getGenAI() {
  if (!ai) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured in environment variables. Please set it in the Secrets panel.");
    }
    ai = new GoogleGenAI({ apiKey });
  }
  return ai;
}

// Define JSON Schema for Gemini structured output
const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    insights: {
      type: Type.ARRAY,
      description: "Business and statistical insights, anomalies, and action items discovered in the data",
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          metric: { type: Type.STRING, description: "Optional highlighted metric or KPI value related to this insight" },
          description: { type: Type.STRING },
          type: { 
            type: Type.STRING, 
            enum: ["trend", "anomaly", "recommendation", "general"] 
          },
          severity: { 
            type: Type.STRING, 
            enum: ["info", "warning", "success"] 
          }
        },
        required: ["title", "description", "type", "severity"]
      }
    },
    charts: {
      type: Type.ARRAY,
      description: "Power BI style visual configurations best suited for analyzing this dataset. You must generate at least 12 distinct, high-fidelity visual cards spanning a diverse selection of the allowed visual types.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          type: { 
            type: Type.STRING, 
            enum: [
              "bar_clustered", "bar_stacked", "bar_stacked_pct", 
              "column_clustered", "column_stacked", "column_stacked_pct", 
              "line", "area", "area_stacked", "line_stacked_column", "line_clustered_column", 
              "pie", "donut", "ribbon", "waterfall", "scatter", "funnel", "gauge", 
              "card", "card_multi_row", "kpi", "scorecard", "table_visual", "matrix_visual", 
              "map_bubble", "map_filled", "key_influencers", "decomposition_tree", "qa_visual", "smart_narrative", 
              "treemap", "sankey", "slicer_visual", "chiclet_slicer", "candlestick", "histogram", 
              "box_whisker", "heat_map_visual", "gantt_chart", "bullet_chart", "tornado_chart", 
              "lollipop_chart", "network_chart", "text_box_visual", "r_visual", "python_visual", "power_apps_visual"
            ] 
          },
          xAxisColumn: { type: Type.STRING, description: "The column name to use for the X axis. Leave empty for 'card' or single-value types." },
          yAxisColumn: { type: Type.STRING, description: "The column name to use for the Y axis (or value column). Leave empty for single-value 'card' or if aggregate is 'count'." },
          aggregateType: { 
            type: Type.STRING, 
            enum: ["sum", "avg", "count", "min", "max", "none"] 
          },
          color: { type: Type.STRING, description: "Suggested Tailwind-compatible hex color or accent color (e.g., #3b82f6)" },
          description: { type: Type.STRING }
        },
        required: ["id", "title", "type", "aggregateType"]
      }
    },
    trendReport: {
      type: Type.OBJECT,
      description: "Comprehensive automated trend report summarizing dataset metrics and projections",
      properties: {
        summary: { type: Type.STRING, description: "Executive summary of the dataset" },
        detailedAnalysis: { type: Type.STRING, description: "Deep analysis of primary trends, columns, and relationships" },
        keyTakeaways: { 
          type: Type.ARRAY, 
          items: { type: Type.STRING } 
        },
        projectedOutlook: { type: Type.STRING, description: "Strategic outlook or data-driven projections for the future" }
      },
      required: ["summary", "detailedAnalysis", "keyTakeaways", "projectedOutlook"]
    },
    suggestedFilters: {
      type: Type.ARRAY,
      description: "Columns from the dataset that would serve as the best interactive slice-and-dice filters (categorical/temporal columns are best)",
      items: { type: Type.STRING }
    }
  },
  required: ["insights", "charts", "trendReport", "suggestedFilters"]
};

// Data Analysis API Route
app.post("/api/analyze-dataset", async (req, res) => {
  try {
    const { datasetName, rowCount, columns, sampleRows } = req.body;

    if (!columns || !sampleRows) {
      return res.status(400).json({ error: "Missing required dataset schema or sample data" });
    }

    const genAI = getGenAI();

    const prompt = `
You are a Senior Data Scientist and Business Intelligence (Power BI) expert. 
Your task is to analyze the following dataset and generate an interactive dashboard configuration, actionable insights, and an automated trend report.

DATASET METADATA:
- Name: ${datasetName || "Uploaded Dataset"}
- Total Rows: ${rowCount}

COLUMNS & STATISTICS:
${JSON.stringify(columns, null, 2)}

SAMPLE DATA (First few rows):
${JSON.stringify(sampleRows, null, 2)}

INSTRUCTIONS:
1. Identify major correlations, trends, outliers, and patterns.
2. Recommend AT LEAST 12 specific Power BI style interactive charts (aim for exactly 12 distinct visualizations) that will yield the most comprehensive, professional insights for this dataset.
   - You MUST select a diverse range of types from the allowed enum. Choose different classes of visuals:
     - Horizontal Bar visuals: 'bar_clustered', 'bar_stacked', 'bar_stacked_pct'
     - Vertical Column visuals: 'column_clustered', 'column_stacked', 'column_stacked_pct'
     - Line & Area: 'line', 'area', 'area_stacked', 'line_stacked_column', 'line_clustered_column'
     - Circular: 'pie', 'donut'
     - Advanced Power BI visuals: 'ribbon', 'waterfall', 'treemap', 'sankey', 'funnel', 'gauge'
     - KPIs: 'card', 'card_multi_row', 'kpi', 'scorecard'
     - Structured Data: 'table_visual', 'matrix_visual'
     - Maps (if geo column exists like Country, City, Latitude, etc.): 'map_bubble', 'map_filled'
     - AI-driven: 'key_influencers', 'decomposition_tree', 'qa_visual', 'smart_narrative'
     - Financial / Stats: 'candlestick', 'histogram', 'box_whisker'
     - Timeline: 'gantt_chart', 'gantt_chart' (timeline of events)
     - Comparison: 'bullet_chart', 'tornado_chart', 'lollipop_chart'
     - Relationship: 'network_chart'
     - Text/Script/Custom: 'text_box_visual', 'r_visual', 'python_visual', 'power_apps_visual'
   - Choose chart types appropriately based on data types: use temporal columns for 'line' or 'gantt_chart', numeric pairs for 'scatter', geographical keys for 'map_bubble', categorical groups for stacked columns, etc.
   - For aggregateType: Use 'sum' or 'avg' for numerical metrics, 'count' to count records, and 'none' if plotting raw values.
3. Generate 3 to 5 clear, narrative AI-driven Insights with specific business value. Highlight specific key metrics if applicable (e.g. "Total Sales: $45,210").
4. Suggest 2 to 4 filter columns from the dataset that the user can use for real-time, interactive slice-and-dice cross-filtering. Categorical columns with relatively low cardinality or clean temporal groups are ideal.
5. Create an Automated Trend Report detailing the current state, future outlook, and structural recommendations.

Return the result as a single, perfectly structured JSON object conforming to the requested schema.
`;

    const response = await genAI.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
        temperature: 0.2, // Low temperature for highly consistent structured output
      }
    });

    const responseText = response.text;
    if (!responseText) {
      throw new Error("Empty response received from Gemini API");
    }

    const result = JSON.parse(responseText);
    res.json(result);
  } catch (error: any) {
    console.error("Error analyzing dataset:", error);
    res.status(500).json({ 
      error: "Failed to analyze dataset with AI", 
      details: error.message || error 
    });
  }
});

// AI Assistant Chat API Route
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, datasetName, rowCount, columns, sampleRows, activeFilters } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages history is required" });
    }

    const genAI = getGenAI();

    const systemInstruction = `You are Yash, an expert AI Data Assistant inside an interactive BI Dashboard called "AI Power BI Dashboard".
You have full access to the currently active dataset.

DATASET CONTEXT:
- Name: ${datasetName || "Uploaded Dataset"}
- Row Count: ${rowCount || 0}
- Active Slicers/Filters Applied: ${JSON.stringify(activeFilters || {})}
- Column Dimensions: ${JSON.stringify(columns || [], null, 2)}
- Sample Data (First few rows): ${JSON.stringify(sampleRows || [], null, 2)}

YOUR INSTRUCTIONS:
1. Provide highly professional, helpful, and executive-level answers about the dataset.
2. If asked about outliers, trends, or anomalies, refer to the data and also remind the user that they can use the dedicated "Anomaly Detection" and "Predictive Forecasting" tabs in the dashboard for interactive statistical models.
3. Keep your answers concise, scannable, and formatted cleanly using markdown (bullet points, bold highlights, etc.). Avoid dry developer jargon and do not use unrequested self-praise.
`;

    // Map client messages to Gemini content format
    const contents = messages.map((m: any) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.text }]
    }));

    const response = await genAI.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction,
        temperature: 0.3,
      }
    });

    res.json({ reply: response.text });
  } catch (error: any) {
    console.error("Error in AI Chat:", error);
    res.status(500).json({ error: "Failed to process chat message with AI", details: error.message || error });
  }
});

// AI Anomaly Detection Schema
const anomalySchema: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING, description: "Executive summary of the anomaly detection findings" },
    detailedAnalysis: { type: Type.STRING, description: "Detailed narrative analysis of the unusual patterns or outliers" },
    takeaways: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "List of 3-5 operational takeaways or action items to investigate these anomalies"
    },
    explanations: {
      type: Type.ARRAY,
      description: "Explanations for specific anomalous columns or rows",
      items: {
        type: Type.OBJECT,
        properties: {
          column: { type: Type.STRING },
          pattern: { type: Type.STRING, description: "Description of the anomaly pattern (e.g. extreme value spike, unexpected cluster)" },
          operationalRisk: { type: Type.STRING, description: "The business risk associated with this anomaly" }
        },
        required: ["column", "pattern", "operationalRisk"]
      }
    }
  },
  required: ["summary", "detailedAnalysis", "takeaways", "explanations"]
};

// AI-Driven Anomaly Detection API Route
app.post("/api/detect-anomalies", async (req, res) => {
  try {
    const { datasetName, columns, rows } = req.body;

    if (!columns || !rows || !Array.isArray(rows)) {
      return res.status(400).json({ error: "Missing required columns or rows for anomaly detection" });
    }

    // 1. Perform high-precision mathematical outlier detection (IQR Method) on server
    const numericColumns = columns.filter((c: any) => c.type === "numeric").map((c: any) => c.name);
    const mathOutliers: any[] = [];

    numericColumns.forEach((colName: string) => {
      const values = rows
        .map((r) => Number(r[colName]))
        .filter((v) => !isNaN(v));

      if (values.length < 4) return; // Need enough data points

      // Calculate Percentiles
      const sorted = [...values].sort((a, b) => a - b);
      const q1Index = Math.floor(sorted.length * 0.25);
      const q3Index = Math.floor(sorted.length * 0.75);
      const q1 = sorted[q1Index];
      const q3 = sorted[q3Index];
      const iqr = q3 - q1;

      const lowerBound = q1 - 1.5 * iqr;
      const upperBound = q3 + 1.5 * iqr;

      // Identify outliers in rows
      rows.forEach((row, rowIndex) => {
        const val = Number(row[colName]);
        if (!isNaN(val) && (val < lowerBound || val > upperBound)) {
          mathOutliers.push({
            rowIndex,
            columnName: colName,
            value: val,
            bounds: { lowerBound, upperBound },
            rowSnippet: row // include some row details
          });
        }
      });
    });

    // 2. Feed the exact mathematical outliers to Gemini for contextual narrative synthesis
    const genAI = getGenAI();
    
    // Select top 30 outliers for prompt safety limits
    const sampleOutliers = mathOutliers.slice(0, 30).map(o => ({
      rowIndex: o.rowIndex,
      column: o.columnName,
      value: o.value,
      normalRange: `[${o.bounds.lowerBound.toFixed(1)} to ${o.bounds.upperBound.toFixed(1)}]`,
      rowData: Object.entries(o.rowSnippet).slice(0, 5).reduce((acc: any, [k, v]) => {
        acc[k] = v;
        return acc;
      }, {})
    }));

    const prompt = `
You are a Senior Forensics Data Analyst and Business Risk Auditor.
We have run an Interquartile Range (IQR) statistical outlier scan over our dataset and flagged severe mathematical anomalies.

DATASET METADATA:
- Name: ${datasetName || "Uploaded Dataset"}
- Total Row Count: ${rows.length}
- Total Outlier Points Found: ${mathOutliers.length}

STATISTICALLY FLAGGED ANOMALIES (Top sample):
${JSON.stringify(sampleOutliers, null, 2)}

INSTRUCTIONS:
1. Provide an executive-level summary and detailed forensic explanation of these anomalies.
2. Group the explanations by affected column. Tell us what could realistically trigger these spikes, dips, or clusters in a real-world corporate or operational scenario (e.g. data reporting errors, fraud, sudden demand spikes, seasonal shifts).
3. Synthesize 3 to 5 operational, concrete takeaways for what investigations, database audits, or business strategies should be initiated immediately.

Return the result as a single, perfectly structured JSON object conforming to the requested schema.
`;

    const response = await genAI.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: anomalySchema,
        temperature: 0.2
      }
    });

    const responseText = response.text;
    if (!responseText) {
      throw new Error("No response received from Gemini API during anomaly analysis");
    }

    const aiAnalysis = JSON.parse(responseText);

    // Return combined mathematical and AI results
    res.json({
      mathOutliers: mathOutliers.map(o => ({
        rowIndex: o.rowIndex,
        columnName: o.columnName,
        value: o.value,
        lowerBound: o.bounds.lowerBound,
        upperBound: o.bounds.upperBound,
        row: o.rowSnippet
      })),
      aiReport: aiAnalysis
    });
  } catch (error: any) {
    console.error("Error in AI Anomaly Detection:", error);
    res.status(500).json({ error: "Failed to process anomaly detection with AI", details: error.message || error });
  }
});

// Serve health status
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

// Vite middleware and Static file serving integration
async function configureServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite development middleware integrated.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving static build from: " + distPath);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

configureServer();
