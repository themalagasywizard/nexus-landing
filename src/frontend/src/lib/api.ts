/**
 * NEXUS AI - API Client
 * Client for communicating with the NEXUS AI backend
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface DataSource {
  id: string;
  name: string;
  type: string;
  status: 'disconnected' | 'connecting' | 'connected' | 'error';
}

export interface QueryResult {
  success: boolean;
  data?: unknown;
  error?: string;
  rowsAffected?: number;
  executionTimeMs: number;
  source: string;
}

export interface DataSourceSchema {
  sourceId: string;
  tables?: Array<{
    name: string;
    columns: Array<{ name: string; type: string; nullable: boolean }>;
  }>;
  endpoints?: Array<{
    path: string;
    method: string;
    description?: string;
  }>;
  fields?: Array<{
    name: string;
    type: string;
    description?: string;
  }>;
}

export interface ReportConfig {
  name: string;
  description?: string;
  dataSourceIds: string[];
  queries: ReportQuery[];
  format: 'markdown' | 'html' | 'json' | 'csv';
  type: 'summary' | 'detailed' | 'comparison' | 'trend' | 'custom';
  sections?: ReportSection[];
  llmPrompt?: string;
}

export interface ReportQuery {
  id: string;
  name: string;
  description?: string;
  connectorId: string;
  query: string;
}

export interface ReportSection {
  id: string;
  title: string;
  content?: string;
  queryId?: string;
}

export interface GeneratedReport {
  id: string;
  name: string;
  description?: string;
  type: string;
  format: string;
  generatedAt: string;
  executionTimeMs: number;
  sections: ReportSectionResult[];
  error?: string;
}

export interface ReportSectionResult {
  id: string;
  title: string;
  content?: string;
  data?: unknown[];
  summary?: Record<string, number>;
}

export interface ReportMetadata {
  id: string;
  name: string;
  description?: string;
  type: string;
  format: string;
  generatedAt: string;
  executionTimeMs: number;
  hasError: boolean;
}

class NexusAPI {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }
    
    return data;
  }

  // Health check
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    return this.request('/health');
  }

  // Data Sources
  async getDataSources(): Promise<{ success: boolean; data: DataSource[] }> {
    return this.request('/api/datasources');
  }

  async addDataSource(
    name: string,
    type: string,
    config: Record<string, unknown>
  ): Promise<{ success: boolean; id?: string; error?: string }> {
    return this.request('/api/datasources', {
      method: 'POST',
      body: JSON.stringify({ name, type, config }),
    });
  }

  async getDataSource(id: string): Promise<{ success: boolean; data: DataSource }> {
    return this.request(`/api/datasources/${id}`);
  }

  async removeDataSource(id: string): Promise<{ success: boolean; error?: string }> {
    return this.request(`/api/datasources/${id}`, {
      method: 'DELETE',
    });
  }

  async testConnection(id: string): Promise<{ success: boolean; error?: string }> {
    return this.request(`/api/datasources/${id}/test`, {
      method: 'POST',
    });
  }

  async query(id: string, query: string): Promise<QueryResult> {
    return this.request(`/api/datasources/${id}/query`, {
      method: 'POST',
      body: JSON.stringify({ query }),
    });
  }

  async getSchema(id: string): Promise<{ success: boolean; data: DataSourceSchema }> {
    return this.request(`/api/datasources/${id}/schema`);
  }

  // Reports
  async getReports(): Promise<{ success: boolean; data: ReportMetadata[] }> {
    return this.request('/api/reports');
  }

  async createReport(config: ReportConfig): Promise<{ success: boolean; id?: string; error?: string }> {
    return this.request('/api/reports', {
      method: 'POST',
      body: JSON.stringify(config),
    });
  }

  async generateReportFromPrompt(
    dataSourceIds: string[],
    prompt: string,
    format: 'markdown' | 'html' | 'json' | 'csv' = 'markdown'
  ): Promise<{ success: boolean; data?: GeneratedReport; error?: string }> {
    return this.request('/api/reports/generate', {
      method: 'POST',
      body: JSON.stringify({ dataSourceIds, prompt, format }),
    });
  }

  async getReport(id: string): Promise<{ success: boolean; data: GeneratedReport }> {
    return this.request(`/api/reports/${id}`);
  }

  async getFormattedReport(id: string, format: 'markdown' | 'html' | 'json' | 'csv'): Promise<string> {
    const response = await fetch(`${this.baseUrl}/api/reports/${id}/format/${format}`);
    return response.text();
  }

  async deleteReport(id: string): Promise<{ success: boolean; error?: string }> {
    return this.request(`/api/reports/${id}`, {
      method: 'DELETE',
    });
  }
}

export const nexusAPI = new NexusAPI();
export default nexusAPI;
