import { Dataset, ColumnMetadata } from "../types";

export function parseCSV(csvText: string, filename: string): Dataset {
  const lines: string[] = [];
  let currentLine = '';
  let inQuotes = false;

  // Split lines while respecting double quotes
  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === '\r') {
      continue; // Skip carriage return
    } else if (char === '\n' && !inQuotes) {
      lines.push(currentLine);
      currentLine = '';
      continue;
    }
    currentLine += char;
  }
  if (currentLine) {
    lines.push(currentLine);
  }

  if (lines.length < 2) {
    throw new Error("Dataset must contain a header row and at least one data row.");
  }

  // Parse headers
  const headers = parseLine(lines[0]);
  const rows: Record<string, any>[] = [];

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const values = parseLine(lines[i]);
    const rowObj: Record<string, any> = {};
    
    headers.forEach((header, index) => {
      const rawVal = values[index] !== undefined ? values[index].trim() : '';
      
      // Clean quotes
      let val: any = rawVal;
      if (val.startsWith('"') && val.endsWith('"')) {
        val = val.substring(1, val.length - 1);
      }
      
      // Attempt to convert to number
      if (val !== '' && !isNaN(Number(val))) {
        val = Number(val);
      }
      
      rowObj[header] = val;
    });
    rows.push(rowObj);
  }

  // Create columns metadata
  const columns: ColumnMetadata[] = headers.map((header) => {
    const nonNullValues = rows
      .map((r) => r[header])
      .filter((v) => v !== undefined && v !== null && v !== '');

    const sampleValues = nonNullValues.slice(0, 5).map(String);
    
    // Determine type
    let type: 'numeric' | 'categorical' | 'temporal' | 'text' = 'categorical';
    
    const isAllNumeric = nonNullValues.every((v) => typeof v === 'number');
    const isDatePattern = nonNullValues.some((v) => {
      if (typeof v !== 'string') return false;
      // Simple date pattern regex: YYYY-MM-DD or MM/DD/YYYY or DD-MM-YYYY
      return /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$|^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(v);
    });

    if (isAllNumeric) {
      type = 'numeric';
    } else if (isDatePattern) {
      type = 'temporal';
    } else {
      const uniqueVals = new Set(nonNullValues);
      if (uniqueVals.size > 20 && uniqueVals.size > nonNullValues.length * 0.7) {
        type = 'text';
      } else {
        type = 'categorical';
      }
    }

    // Compile Stats
    const stats: any = {
      missingCount: rows.length - nonNullValues.length,
      uniqueCount: new Set(nonNullValues).size,
    };

    if (type === 'numeric') {
      const numericVals = nonNullValues as number[];
      stats.min = Math.min(...numericVals);
      stats.max = Math.max(...numericVals);
      stats.mean = numericVals.reduce((acc, curr) => acc + curr, 0) / (numericVals.length || 1);
      
      const sorted = [...numericVals].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      stats.median = sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    } else if (type === 'categorical') {
      // Top categories
      const counts: Record<string, number> = {};
      nonNullValues.forEach((v) => {
        const strVal = String(v);
        counts[strVal] = (counts[strVal] || 0) + 1;
      });

      stats.categories = Object.entries(counts)
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);
    }

    return {
      name: header,
      type,
      sampleValues,
      stats,
    };
  });

  return {
    headers,
    rows,
    columns,
    name: filename,
  };
}

function parseLine(line: string): string[] {
  const result: string[] = [];
  let currentVal = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
      currentVal += char;
    } else if (char === ',' && !inQuotes) {
      result.push(currentVal);
      currentVal = '';
    } else {
      currentVal += char;
    }
  }
  result.push(currentVal);
  return result;
}

export function parseJSON(jsonText: string, filename: string): Dataset {
  const rawData = JSON.parse(jsonText);
  let rows: Record<string, any>[] = [];

  if (Array.isArray(rawData)) {
    rows = rawData;
  } else if (rawData && typeof rawData === 'object') {
    // If it's nested (e.g. { data: [...] }), try to find the array
    const arrayKey = Object.keys(rawData).find((key) => Array.isArray(rawData[key]));
    if (arrayKey) {
      rows = rawData[arrayKey];
    } else {
      rows = [rawData];
    }
  }

  if (rows.length === 0) {
    throw new Error("JSON file must contain an array of data objects.");
  }

  // Get all unique headers from all rows
  const headersSet = new Set<string>();
  rows.forEach((row) => {
    Object.keys(row).forEach((key) => {
      if (typeof row[key] !== 'object' || row[key] === null) {
        headersSet.add(key);
      }
    });
  });

  const headers = Array.from(headersSet);
  
  // Format rows so that every row has the same fields
  const formattedRows = rows.map((row) => {
    const rowObj: Record<string, any> = {};
    headers.forEach((header) => {
      rowObj[header] = row[header] !== undefined ? row[header] : '';
    });
    return rowObj;
  });

  // Calculate stats and types, reusing CSV metadata calculations
  const mockCSVText = [
    headers.join(','),
    ...formattedRows.map((r) => headers.map((h) => JSON.stringify(r[h])).join(',')),
  ].join('\n');

  return parseCSV(mockCSVText, filename);
}
