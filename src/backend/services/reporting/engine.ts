/**
 * NEXUS AI - Report Generation Engine
 * Core engine for generating AI-powered reports from data sources
 */

import { QueryResult } from '../types';
import { ConnectorManager } from '../connectors/manager';

export type ReportFormat = 'markdown' | 'html' | 'json' | 'csv';
export type ReportType = 'summary' | 'detailed' | 'comparison' | 'trend' | 'custom';

export interface ReportConfig {
  id?: string;
  name: string;
  description?: string;
  dataSourceIds: string[];
  queries: ReportQuery[];
  format: ReportFormat;
  type: ReportType;
  sections?: ReportSection[];
  llmPrompt?: string; // Custom prompt for LLM analysis
}

export interface ReportQuery {
  id: string;
  name: string;
  description?: string;
  connectorId: string;
  query: string;
  transform?: DataTransform;
}

export interface DataTransform {
  filter?: string;
  sort?: { field: string; direction: 'asc' | 'desc' };
  limit?: number;
  aggregates?: AggregateConfig[];
}

export interface AggregateConfig {
  column: string;
  operation: 'sum' | 'avg' | 'min' | 'max' | 'count' | 'count_distinct';
  alias?: string;
}

export interface ReportSection {
  id: string;
  title: string;
  content?: string; // Static content or LLM-generated
  queryId?: string; // Link to a query for dynamic content
  chart?: ChartConfig;
}

export interface ChartConfig {
  type: 'bar' | 'line' | 'pie' | 'table' | 'number';
  xAxis?: string;
  yAxis?: string | string[];
  title?: string;
}

export interface GeneratedReport {
  id: string;
  name: string;
  description?: string;
  type: ReportType;
  format: ReportFormat;
  generatedAt: Date;
  executionTimeMs: number;
  sections: ReportSectionResult[];
  rawData: Map<string, unknown[]>;
  llmAnalysis?: string;
  error?: string;
}

export interface ReportSectionResult {
  id: string;
  title: string;
  content?: string;
  data?: unknown[];
  chart?: ChartConfig;
  summary?: Record<string, number>;
}

export class ReportEngine {
  private connectorManager: ConnectorManager;
  private static instance: ReportEngine;

  private constructor() {
    this.connectorManager = ConnectorManager.getInstance();
  }

  static getInstance(): ReportEngine {
    if (!ReportEngine.instance) {
      ReportEngine.instance = new ReportEngine();
    }
    return ReportEngine.instance;
  }

  /**
   * Generate a complete report from configuration
   */
  async generateReport(config: ReportConfig): Promise<GeneratedReport> {
    const startTime = Date.now();
    const reportId = config.id || `report_${Date.now()}`;
    
    const report: GeneratedReport = {
      id: reportId,
      name: config.name,
      description: config.description,
      type: config.type,
      format: config.format,
      generatedAt: new Date(),
      executionTimeMs: 0,
      sections: [],
      rawData: new Map(),
    };

    try {
      // Execute all queries
      for (const query of config.queries) {
        const result = await this.connectorManager.query(
          query.connectorId,
          query.query
        );

        if (result.success && result.data) {
          let data = Array.isArray(result.data) ? result.data : [result.data];
          
          // Apply transformations
          if (query.transform) {
            data = this.transformData(data, query.transform);
          }

          report.rawData.set(query.id, data);
        } else {
          console.error(`Query ${query.id} failed: ${result.error}`);
        }
      }

      // Generate section content
      if (config.sections) {
        for (const section of config.sections) {
          const sectionResult = await this.generateSection(
            section,
            report.rawData,
            config.llmPrompt
          );
          report.sections.push(sectionResult);
        }
      } else {
        // Auto-generate sections from queries
        report.sections = await this.generateAutoSections(
          config.queries,
          report.rawData
        );
      }

      report.executionTimeMs = Date.now() - startTime;
      return report;
    } catch (error) {
      report.error = error instanceof Error ? error.message : 'Unknown error';
      report.executionTimeMs = Date.now() - startTime;
      return report;
    }
  }

  /**
   * Generate a report from a natural language request
   */
  async generateFromPrompt(
    dataSourceIds: string[],
    prompt: string,
    format: ReportFormat = 'markdown'
  ): Promise<GeneratedReport> {
    // For MVP, we'll parse the prompt to determine what queries to run
    // In production, this would use an LLM to determine the queries
    
    const queries = await this.suggestQueriesFromPrompt(dataSourceIds, prompt);
    
    const config: ReportConfig = {
      name: 'AI Generated Report',
      description: prompt,
      dataSourceIds,
      queries,
      format,
      type: 'custom',
      llmPrompt: prompt,
    };

    return this.generateReport(config);
  }

  /**
   * Suggest queries based on a natural language prompt
   */
  private async suggestQueriesFromPrompt(
    dataSourceIds: string[],
    prompt: string
  ): Promise<ReportQuery[]> {
    const queries: ReportQuery[] = [];
    
    // Simple keyword-based query suggestion for MVP
    const lowerPrompt = prompt.toLowerCase();
    
    for (const dsId of dataSourceIds) {
      try {
        const schema = await this.connectorManager.getSchema(dsId);
        
        // Check for common keywords
        if (lowerPrompt.includes('total') || lowerPrompt.includes('sum')) {
          queries.push({
            id: `${dsId}_total`,
            name: 'Total Summary',
            connectorId: dsId,
            query: '*',
            transform: { aggregates: [{ column: '*', operation: 'count' }] }
          });
        }
        
        if (lowerPrompt.includes('recent') || lowerPrompt.includes('latest')) {
          queries.push({
            id: `${dsId}_recent`,
            name: 'Recent Records',
            connectorId: dsId,
            query: '*',
            transform: { limit: 10, sort: { field: 'created_at', direction: 'desc' } }
          });
        }
        
        // Default: get all data
        if (queries.length === 0) {
          queries.push({
            id: `${dsId}_all`,
            name: 'All Data',
            connectorId: dsId,
            query: '*',
          });
        }
      } catch (error) {
        console.error(`Failed to get schema for ${dsId}:`, error);
      }
    }
    
    return queries;
  }

  /**
   * Transform data based on configuration
   */
  private transformData(data: unknown[], transform: DataTransform): unknown[] {
    let result = [...data];

    // Filter
    if (transform.filter) {
      // Simple filter parsing - in production use a proper query parser
      result = result.filter((row: unknown) => {
        const obj = row as Record<string, unknown>;
        // Handle simple "field:value" filters
        const [field, value] = transform.filter!.split(':');
        if (field && value) {
          return String(obj[field]) === value;
        }
        return true;
      });
    }

    // Sort
    if (transform.sort) {
      result.sort((a: unknown, b: unknown) => {
        const objA = a as Record<string, unknown>;
        const objB = b as Record<string, unknown>;
        const aVal = objA[transform.sort!.field];
        const bVal = objB[transform.sort!.field];
        
        if (aVal === bVal) return 0;
        if (aVal === null || aVal === undefined) return 1;
        if (bVal === null || bVal === undefined) return -1;
        
        const comparison = aVal < bVal ? -1 : 1;
        return transform.sort!.direction === 'asc' ? comparison : -comparison;
      });
    }

    // Limit
    if (transform.limit) {
      result = result.slice(0, transform.limit);
    }

    // Aggregates
    if (transform.aggregates && transform.aggregates.length > 0) {
      const summary: Record<string, number> = {};
      
      for (const agg of transform.aggregates) {
        if (agg.column === '*' && agg.operation === 'count') {
          summary[agg.alias || 'count'] = result.length;
        } else {
          const values = result
            .map((row: unknown) => (row as Record<string, unknown>)[agg.column])
            .filter((v: unknown) => v !== null && v !== undefined) as number[];
          
          switch (agg.operation) {
            case 'sum':
              summary[agg.alias || `sum_${agg.column}`] = values.reduce((a, b) => a + Number(b), 0);
              break;
            case 'avg':
              summary[agg.alias || `avg_${agg.column}`] = values.length > 0 
                ? values.reduce((a, b) => a + Number(b), 0) / values.length 
                : 0;
              break;
            case 'min':
              summary[agg.alias || `min_${agg.column}`] = Math.min(...values);
              break;
            case 'max':
              summary[agg.alias || `max_${agg.column}`] = Math.max(...values);
              break;
            case 'count':
              summary[agg.alias || `count_${agg.column}`] = values.length;
              break;
            case 'count_distinct':
              summary[agg.alias || `distinct_${agg.column}`] = new Set(values).size;
              break;
          }
        }
      }
      
      // Add summary to first element (hack for now)
      if (result.length > 0) {
        (result[0] as Record<string, unknown>)._summary = summary;
      }
    }

    return result;
  }

  /**
   * Generate a single report section
   */
  private async generateSection(
    section: ReportSection,
    rawData: Map<string, unknown[]>,
    llmPrompt?: string
  ): Promise<ReportSectionResult> {
    const result: ReportSectionResult = {
      id: section.id,
      title: section.title,
    };

    // Get data from linked query
    if (section.queryId) {
      const data = rawData.get(section.queryId);
      if (data) {
        result.data = data;
        
        // Generate summary statistics
        result.summary = this.generateSummary(data);
      }
    }

    // Generate content
    if (section.content) {
      result.content = section.content;
    } else if (result.data) {
      // Auto-generate content from data
      result.content = this.generateSectionContent(result.data, result.summary);
    }

    // Chart config
    if (section.chart) {
      result.chart = section.chart;
    }

    return result;
  }

  /**
   * Generate summary statistics for data
   */
  private generateSummary(data: unknown[]): Record<string, number> {
    if (!data || data.length === 0) return {};
    
    const summary: Record<string, number> = {
      totalRows: data.length,
    };

    // Get numeric columns
    const firstRow = data[0] as Record<string, unknown>;
    const numericColumns: string[] = [];
    
    for (const [key, value] of Object.entries(firstRow)) {
      if (typeof value === 'number') {
        numericColumns.push(key);
      }
    }

    // Calculate stats for numeric columns
    for (const col of numericColumns) {
      const values = data
        .map(row => (row as Record<string, unknown>)[col])
        .filter(v => typeof v === 'number') as number[];
      
      if (values.length > 0) {
        summary[`${col}_sum`] = values.reduce((a, b) => a + b, 0);
        summary[`${col}_avg`] = values.reduce((a, b) => a + b, 0) / values.length;
        summary[`${col}_min`] = Math.min(...values);
        summary[`${col}_max`] = Math.max(...values);
      }
    }

    return summary;
  }

  /**
   * Generate readable content from data
   */
  private generateSectionContent(data: unknown[], summary?: Record<string, number>): string {
    const lines: string[] = [];
    
    lines.push(`Found **${data.length}** records.`);
    
    if (summary) {
      lines.push('\n**Summary:**');
      for (const [key, value] of Object.entries(summary)) {
        const label = key.replace(/_/g, ' ');
        lines.push(`- ${label}: **${typeof value === 'number' ? value.toLocaleString() : value}**`);
      }
    }

    // Add sample data (first 5 rows)
    if (data.length > 0) {
      lines.push('\n**Sample Data:**');
      const sample = data.slice(0, 5);
      const keys = Object.keys(sample[0] as object).filter(k => !k.startsWith('_'));
      
      // Header
      lines.push('| ' + keys.join(' | ') + ' |');
      lines.push('| ' + keys.map(() => '---').join(' | ') + ' |');
      
      // Rows
      for (const row of sample) {
        const obj = row as Record<string, unknown>;
        lines.push('| ' + keys.map(k => String(obj[k] ?? '')).join(' | ') + ' |');
      }
    }

    return lines.join('\n');
  }

  /**
   * Auto-generate sections from queries
   */
  private async generateAutoSections(
    queries: ReportQuery[],
    rawData: Map<string, unknown[]>
  ): Promise<ReportSectionResult[]> {
    const sections: ReportSectionResult[] = [];

    for (const query of queries) {
      const data = rawData.get(query.id);
      
      sections.push({
        id: query.id,
        title: query.name || query.id,
        data,
        summary: data ? this.generateSummary(data) : undefined,
        content: data ? this.generateSectionContent(data) : 'No data available',
      });
    }

    return sections;
  }

  /**
   * Format report to desired output
   */
  formatReport(report: GeneratedReport, format: ReportFormat): string {
    switch (format) {
      case 'markdown':
        return this.toMarkdown(report);
      case 'html':
        return this.toHTML(report);
      case 'json':
        return JSON.stringify(report, null, 2);
      case 'csv':
        return this.toCSV(report);
      default:
        return this.toMarkdown(report);
    }
  }

  /**
   * Convert report to Markdown
   */
  private toMarkdown(report: GeneratedReport): string {
    const lines: string[] = [];
    
    lines.push(`# ${report.name}`);
    lines.push('');
    
    if (report.description) {
      lines.push(`*${report.description}*`);
      lines.push('');
    }
    
    lines.push(`**Generated:** ${report.generatedAt.toLocaleString()}`);
    lines.push(`**Type:** ${report.type}`);
    lines.push(`**Execution Time:** ${report.executionTimeMs}ms`);
    lines.push('');
    
    lines.push('---');
    lines.push('');
    
    for (const section of report.sections) {
      lines.push(`## ${section.title}`);
      lines.push('');
      
      if (section.content) {
        lines.push(section.content);
        lines.push('');
      }
      
      if (section.summary) {
        lines.push('**Statistics:**');
        for (const [key, value] of Object.entries(section.summary)) {
          lines.push(`- ${key}: ${value}`);
        }
        lines.push('');
      }
    }
    
    return lines.join('\n');
  }

  /**
   * Convert report to HTML
   */
  private toHTML(report: GeneratedReport): string {
    let html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${report.name}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; }
    h1 { color: #1a1a1a; border-bottom: 2px solid #667eea; padding-bottom: 10px; }
    h2 { color: #333; margin-top: 30px; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
    th { background: #f5f5f5; }
    .meta { color: #666; font-size: 14px; }
    .summary { background: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0; }
  </style>
</head>
<body>
  <h1>${report.name}</h1>
  <p class="meta">Generated: ${report.generatedAt.toLocaleString()} | Type: ${report.type} | Time: ${report.executionTimeMs}ms</p>
`;
    
    if (report.description) {
      html += `  <p><em>${report.description}</em></p>\n`;
    }
    
    for (const section of report.sections) {
      html += `  <h2>${section.title}</h2>\n`;
      
      if (section.content) {
        // Convert markdown to basic HTML
        let content = section.content
          .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
          .replace(/\n/g, '<br>');
        html += `  <p>${content}</p>\n`;
      }
      
      if (section.summary && Object.keys(section.summary).length > 0) {
        html += `  <div class="summary"><strong>Statistics:</strong><ul>\n`;
        for (const [key, value] of Object.entries(section.summary)) {
          html += `    <li>${key}: ${value}</li>\n`;
        }
        html += `  </ul></div>\n`;
      }
    }
    
    html += `</body></html>`;
    return html;
  }

  /**
   * Convert report to CSV (first section's data)
   */
  private toCSV(report: GeneratedReport): string {
    const lines: string[] = [];
    
    for (const section of report.sections) {
      if (section.data && section.data.length > 0) {
        const keys = Object.keys(section.data[0] as object).filter(k => !k.startsWith('_'));
        
        // Header
        lines.push(keys.join(','));
        
        // Rows
        for (const row of section.data) {
          const obj = row as Record<string, unknown>;
          lines.push(keys.map(k => {
            const val = obj[k];
            if (val === null || val === undefined) return '';
            if (typeof val === 'string' && val.includes(',')) return `"${val}"`;
            return String(val);
          }).join(','));
        }
        
        break; // Only first section
      }
    }
    
    return lines.join('\n');
  }
}

export default ReportEngine;
