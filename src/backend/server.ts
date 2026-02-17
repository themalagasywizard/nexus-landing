/**
 * NEXUS AI - Backend Server
 * Main API server entry point
 */

import express from 'express';
import cors from 'cors';
import { DataSourceService } from './services/datasource';
import { ReportService } from './services/reporting';
import { DataSourceType } from './types';

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const dataSourceService = new DataSourceService();
const reportService = ReportService.getInstance();

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Get all data sources
app.get('/api/datasources', (req, res) => {
  const sources = dataSourceService.getDataSources();
  res.json({ success: true, data: sources });
});

// Add a new data source
app.post('/api/datasources', async (req, res) => {
  const { name, type, config } = req.body;
  
  if (!name || !type) {
    return res.status(400).json({ 
      success: false, 
      error: 'Name and type are required' 
    });
  }

  const result = await dataSourceService.addDataSource(
    name, 
    type as DataSourceType, 
    config || {}
  );
  
  res.json(result);
});

// Get a specific data source
app.get('/api/datasources/:id', (req, res) => {
  const { id } = req.params;
  const source = dataSourceService.getDataSource(id);
  
  if (!source) {
    return res.status(404).json({ success: false, error: 'Not found' });
  }
  
  res.json({ success: true, data: source });
});

// Remove a data source
app.delete('/api/datasources/:id', async (req, res) => {
  const { id } = req.params;
  const result = await dataSourceService.removeDataSource(id);
  res.json(result);
});

// Test connection
app.post('/api/datasources/:id/test', async (req, res) => {
  const { id } = req.params;
  const result = await dataSourceService.testConnection(id);
  res.json(result);
});

// Query a data source
app.post('/api/datasources/:id/query', async (req, res) => {
  const { id } = req.params;
  const { query } = req.body;
  
  if (!query) {
    return res.status(400).json({ 
      success: false, 
      error: 'Query is required' 
    });
  }
  
  const result = await dataSourceService.query(id, query);
  res.json(result);
});

// Get schema
app.get('/api/datasources/:id/schema', async (req, res) => {
  const { id } = req.params;
  const schema = await dataSourceService.getSchema(id);
  
  if (!schema) {
    return res.status(404).json({ success: false, error: 'Not found' });
  }
  
  res.json({ success: true, data: schema });
});

// =======================
// REPORT ENDPOINTS
// =======================

// Get all reports
app.get('/api/reports', (req, res) => {
  const reports = reportService.getReportMetadata();
  res.json({ success: true, data: reports });
});

// Create a new report
app.post('/api/reports', async (req, res) => {
  const { name, description, dataSourceIds, queries, format, type, sections, llmPrompt } = req.body;
  
  if (!name || !dataSourceIds || !Array.isArray(dataSourceIds)) {
    return res.status(400).json({ 
      success: false, 
      error: 'Name and dataSourceIds are required' 
    });
  }

  const result = await reportService.createReport({
    name,
    description,
    dataSourceIds,
    queries: queries || [],
    format: format || 'markdown',
    type: type || 'custom',
    sections,
    llmPrompt,
  });
  
  res.json(result);
});

// Generate report from natural language
app.post('/api/reports/generate', async (req, res) => {
  const { dataSourceIds, prompt, format } = req.body;
  
  if (!dataSourceIds || !Array.isArray(dataSourceIds) || !prompt) {
    return res.status(400).json({ 
      success: false, 
      error: 'dataSourceIds and prompt are required' 
    });
  }

  try {
    const report = await reportService.generateFromPrompt(
      dataSourceIds,
      prompt,
      format || 'markdown'
    );
    
    if (report.error) {
      return res.json({ success: false, error: report.error });
    }
    
    res.json({ success: true, data: report });
  } catch (error) {
    res.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to generate report' 
    });
  }
});

// Get a specific report
app.get('/api/reports/:id', (req, res) => {
  const { id } = req.params;
  const report = reportService.getReport(id);
  
  if (!report) {
    return res.status(404).json({ success: false, error: 'Not found' });
  }
  
  res.json({ success: true, data: report });
});

// Get formatted report
app.get('/api/reports/:id/format/:format', (req, res) => {
  const { id, format } = req.params;
  const formatted = reportService.formatReport(id, format as any);
  
  if (!formatted) {
    return res.status(404).json({ success: false, error: 'Not found' });
  }
  
  // Set appropriate content type
  if (format === 'html') {
    res.setHeader('Content-Type', 'text/html');
  } else if (format === 'csv') {
    res.setHeader('Content-Type', 'text/csv');
  } else {
    res.setHeader('Content-Type', 'application/json');
  }
  
  res.send(formatted);
});

// Delete a report
app.delete('/api/reports/:id', (req, res) => {
  const { id } = req.params;
  const deleted = reportService.deleteReport(id);
  
  if (!deleted) {
    return res.status(404).json({ success: false, error: 'Not found' });
  }
  
  res.json({ success: true });
});

// Error handling middleware
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

// Start server only if run directly
if (require.main === module) {
  app.listen(port, () => {
    console.log(`🚀 NEXUS AI Backend running on http://localhost:${port}`);
  });
}

export default app;
