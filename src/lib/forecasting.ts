/**
 * Mathematical Forecasting Models and Confidence Interval calculations
 * Implemented in TypeScript for instant, highly responsive, and reliable predictions.
 */

export type ForecastModelType = "arima" | "smoothing" | "sma";

export interface ForecastPoint {
  name: string;      // Period identifier (e.g. Month, Date, or Index)
  historical: number | null;
  forecast: number | null;
  lowerBound: number | null;
  upperBound: number | null;
}

/**
 * Standard Simple Moving Average (SMA) baseline forecast
 */
export function calculateSMAForecast(
  history: { name: string; value: number }[],
  horizon: number = 6
): ForecastPoint[] {
  if (history.length === 0) return [];
  
  const values = history.map((h) => h.value);
  const n = values.length;
  
  // Fit a standard linear regression to model trend and compute residuals for variance
  let sumX = 0, sumY = 0, sumXX = 0, sumXY = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXX += i * i;
    sumXY += i * values[i];
  }
  
  const slope = n > 1 ? (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX) : 0;
  const intercept = (sumY - slope * sumX) / n;
  
  // Compute standard deviation of residuals for confidence intervals
  let sqResidualSum = 0;
  for (let i = 0; i < n; i++) {
    const fitted = slope * i + intercept;
    sqResidualSum += Math.pow(values[i] - fitted, 2);
  }
  const stdDev = Math.sqrt(sqResidualSum / Math.max(1, n - 2)) || (values[0] * 0.1 || 1);
  
  const results: ForecastPoint[] = history.map((h) => ({
    name: h.name,
    historical: h.value,
    forecast: null,
    lowerBound: null,
    upperBound: null,
  }));
  
  // Generate predictions based on SMA of the last 3 periods + regression trend adjustment
  const lastVal = values[n - 1];
  const windowSize = Math.min(3, n);
  const recentSum = values.slice(n - windowSize).reduce((s, v) => s + v, 0);
  const currentSMA = recentSum / windowSize;
  
  for (let h = 1; h <= horizon; h++) {
    // Forecast is moving average blended with linear trend projection
    const trendContribution = slope * h;
    const predVal = Math.max(0, currentSMA + trendContribution);
    
    // Confidence interval expands as forecast horizon increases
    const marginOfError = 1.96 * stdDev * Math.sqrt(h);
    
    // Generate label
    const label = `P+${h}`;
    
    results.push({
      name: label,
      historical: null,
      forecast: Number(predVal.toFixed(2)),
      lowerBound: Number(Math.max(0, predVal - marginOfError).toFixed(2)),
      upperBound: Number((predVal + marginOfError).toFixed(2)),
    });
  }
  
  return results;
}

/**
 * Holt's Linear Exponential Smoothing (Double Exponential Smoothing)
 * Handles datasets with level and trend components.
 */
export function calculateDoubleExponentialSmoothing(
  history: { name: string; value: number }[],
  horizon: number = 6,
  alpha: number = 0.4, // Level smoothing coefficient
  beta: number = 0.3  // Trend smoothing coefficient
): ForecastPoint[] {
  if (history.length === 0) return [];
  
  const values = history.map((h) => h.value);
  const n = values.length;
  
  const results: ForecastPoint[] = history.map((h) => ({
    name: h.name,
    historical: h.value,
    forecast: null,
    lowerBound: null,
    upperBound: null,
  }));

  if (n < 2) {
    // Fallback if not enough history
    return calculateSMAForecast(history, horizon);
  }

  // Initialization
  let level = values[0];
  let trend = values[1] - values[0];

  // Fit model to history
  const fitted: number[] = [level];
  for (let i = 1; i < n; i++) {
    const prevLevel = level;
    level = alpha * values[i] + (1 - alpha) * (prevLevel + trend);
    trend = beta * (level - prevLevel) + (1 - beta) * trend;
    fitted.push(level + trend);
  }

  // Compute variance of residuals
  let residualVar = 0;
  for (let i = 0; i < n; i++) {
    residualVar += Math.pow(values[i] - fitted[i], 2);
  }
  const stdDev = Math.sqrt(residualVar / Math.max(1, n - 2)) || (values[0] * 0.1 || 1);

  // Project future steps
  for (let h = 1; h <= horizon; h++) {
    const predVal = Math.max(0, level + h * trend);
    
    // Standard error multiplier for Holt's model: expands with horizon
    const factor = 1 + (h - 1) * alpha * beta;
    const marginOfError = 1.96 * stdDev * Math.sqrt(factor * h);
    
    const label = `P+${h}`;
    
    results.push({
      name: label,
      historical: null,
      forecast: Number(predVal.toFixed(2)),
      lowerBound: Number(Math.max(0, predVal - marginOfError).toFixed(2)),
      upperBound: Number((predVal + marginOfError).toFixed(2)),
    });
  }

  return results;
}

/**
 * AutoRegressive AR(1) Model (Simplified representation of ARIMA)
 * Captures self-correlation trends.
 */
export function calculateARIMAForecast(
  history: { name: string; value: number }[],
  horizon: number = 6
): ForecastPoint[] {
  if (history.length === 0) return [];
  
  const values = history.map((h) => h.value);
  const n = values.length;

  if (n < 3) {
    return calculateDoubleExponentialSmoothing(history, horizon);
  }

  const results: ForecastPoint[] = history.map((h) => ({
    name: h.name,
    historical: h.value,
    forecast: null,
    lowerBound: null,
    upperBound: null,
  }));

  // Create 1-lag pairs for AutoRegression fitting: Y_t = c + phi * Y_t-1
  let sumX = 0, sumY = 0, sumXX = 0, sumXY = 0;
  const m = n - 1;
  for (let i = 0; i < m; i++) {
    const x = values[i];
    const y = values[i + 1];
    sumX += x;
    sumY += y;
    sumXX += x * x;
    sumXY += x * y;
  }

  const denominator = m * sumXX - sumX * sumX;
  const phi = denominator !== 0 ? (m * sumXY - sumX * sumY) / denominator : 0.5;
  const c = (sumY - phi * sumX) / m;

  // Clamp phi to maintain stability (prevent exponential explosion or oscillation)
  const phiClamped = Math.max(-0.9, Math.min(0.9, phi));

  // Compute residual standard deviation
  let residualSum = 0;
  for (let i = 0; i < m; i++) {
    const pred = c + phiClamped * values[i];
    residualSum += Math.pow(values[i + 1] - pred, 2);
  }
  const stdDev = Math.sqrt(residualSum / Math.max(1, m - 1)) || (values[0] * 0.1 || 1);

  // Generate forecasts
  let currentY = values[n - 1];
  for (let h = 1; h <= horizon; h++) {
    const predVal = Math.max(0, c + phiClamped * currentY);
    currentY = predVal;

    // Confidence interval for AR(1)
    // Variance of forecast error = stdDev^2 * Sum_{i=0}^{h-1}(phi^2i)
    let sumPhiPower = 0;
    for (let j = 0; j < h; j++) {
      sumPhiPower += Math.pow(phiClamped, 2 * j);
    }
    const forecastErr = stdDev * Math.sqrt(sumPhiPower);
    const marginOfError = 1.96 * forecastErr;

    const label = `P+${h}`;

    results.push({
      name: label,
      historical: null,
      forecast: Number(predVal.toFixed(2)),
      lowerBound: Number(Math.max(0, predVal - marginOfError).toFixed(2)),
      upperBound: Number((predVal + marginOfError).toFixed(2)),
    });
  }

  return results;
}
