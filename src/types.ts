export interface ColumnMetadata {
  name: string;
  type: 'numeric' | 'categorical' | 'temporal' | 'text';
  sampleValues: string[];
  stats?: {
    min?: number;
    max?: number;
    mean?: number;
    median?: number;
    uniqueCount?: number;
    missingCount?: number;
    categories?: { value: string; count: number }[];
  };
}

export interface Dataset {
  headers: string[];
  rows: Record<string, any>[];
  columns: ColumnMetadata[];
  name: string;
}

export interface ChartConfig {
  id: string;
  title: string;
  type: 'bar' | 'line' | 'pie' | 'area' | 'scatter' | 'card' | 'radar' | 'composed' | string;
  xAxisColumn?: string;
  yAxisColumn?: string;
  aggregateType?: 'sum' | 'avg' | 'count' | 'min' | 'max' | 'none';
  color?: string;
  description?: string;
}

export interface AIInsight {
  title: string;
  metric?: string;
  description: string;
  type: 'trend' | 'anomaly' | 'recommendation' | 'general';
  severity: 'info' | 'warning' | 'success';
}

export interface AutomatedTrendReport {
  summary: string;
  detailedAnalysis: string;
  keyTakeaways: string[];
  projectedOutlook: string;
}

export interface AnalysisResponse {
  insights: AIInsight[];
  charts: ChartConfig[];
  trendReport: AutomatedTrendReport;
  suggestedFilters: string[];
}

export interface VersionRecord {
  id: string;
  timestamp: string;
  authorEmail: string;
  summary: string;
  datasetName: string;
  chartCount: number;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  ownerId: string;
  ownerEmail: string;
  sharedWith: string[]; // List of emails
  isPublic: boolean;
  dataset: Dataset | null;
  analysis: AnalysisResponse | null;
  versionHistory?: VersionRecord[];
}
