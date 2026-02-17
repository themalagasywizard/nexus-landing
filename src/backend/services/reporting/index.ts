/**
 * NEXUS AI - Report Service
 * Service layer for managing reports
 */

import { ReportEngine, ReportConfig, GeneratedReport, ReportFormat } from './engine';

export class ReportService {
  private engine: ReportEngine;
  private reports: Map<string, GeneratedReport> = new Map();
  private static instance: ReportService;

  private constructor() {
    this.engine = ReportEngine.getInstance();
  }

  static getInstance(): ReportService {
    if (!ReportService.instance) {
      ReportService.instance = new ReportService();
    }
    return ReportService.instance;
  }

  /**
   * Create a new report configuration
   */
  async createReport(config: ReportConfig): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      const report = await this.engine.generateReport(config);
      
      if (report.error) {
        return { success: false, error: report.error };
      }

      this.reports.set(report.id, report);
      return { success: true, id: report.id };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to create report' 
      };
    }
  }

  /**
   * Generate a report from natural language prompt
   */
  async generateFromPrompt(
    dataSourceIds: string[],
    prompt: string,
    format: ReportFormat = 'markdown'
  ): Promise<GeneratedReport> {
    return this.engine.generateFromPrompt(dataSourceIds, prompt, format);
  }

  /**
   * Get a report by ID
   */
  getReport(id: string): GeneratedReport | undefined {
    return this.reports.get(id);
  }

  /**
   * Get all reports
   */
  getAllReports(): GeneratedReport[] {
    return Array.from(this.reports.values());
  }

  /**
   * Format a report to a specific format
   */
  formatReport(id: string, format: ReportFormat): string | null {
    const report = this.reports.get(id);
    if (!report) return null;
    
    return this.engine.formatReport(report, format);
  }

  /**
   * Delete a report
   */
  deleteReport(id: string): boolean {
    return this.reports.delete(id);
  }

  /**
   * Get report metadata (without full data)
   */
  getReportMetadata(): Array<{
    id: string;
    name: string;
    description?: string;
    type: string;
    format: string;
    generatedAt: Date;
    executionTimeMs: number;
    hasError: boolean;
  }> {
    return Array.from(this.reports.values()).map(report => ({
      id: report.id,
      name: report.name,
      description: report.description,
      type: report.type,
      format: report.format,
      generatedAt: report.generatedAt,
      executionTimeMs: report.executionTimeMs,
      hasError: !!report.error,
    }));
  }
}

export default ReportService;
