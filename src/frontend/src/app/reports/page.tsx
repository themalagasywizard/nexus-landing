'use client';

import { useState, useEffect } from 'react';
import { nexusAPI, ReportMetadata, GeneratedReport } from '../lib/api';

export default function ReportsPage() {
  const [reports, setReports] = useState<ReportMetadata[]>([]);
  const [selectedReport, setSelectedReport] = useState<GeneratedReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [dataSourceId, setDataSourceId] = useState('');
  const [dataSources, setDataSources] = useState<{ id: string; name: string }[]>([]);
  const [format, setFormat] = useState<'markdown' | 'html' | 'json'>('markdown');

  useEffect(() => {
    loadReports();
    loadDataSources();
  }, []);

  const loadReports = async () => {
    try {
      const response = await nexusAPI.getReports();
      if (response.success) {
        setReports(response.data);
      }
    } catch (error) {
      console.error('Failed to load reports:', error);
    }
    setLoading(false);
  };

  const loadDataSources = async () => {
    try {
      const response = await nexusAPI.getDataSources();
      if (response.success && response.data.length > 0) {
        setDataSources(response.data.map(ds => ({ id: ds.id, name: ds.name })));
        setDataSourceId(response.data[0].id);
      }
    } catch (error) {
      console.error('Failed to load data sources:', error);
    }
  };

  const generateReport = async () => {
    if (!prompt.trim() || !dataSourceId) return;

    setGenerating(true);
    try {
      const result = await nexusAPI.generateReportFromPrompt(
        [dataSourceId],
        prompt,
        format
      );

      if (result.success && result.data) {
        setSelectedReport(result.data);
        await loadReports();
      } else {
        alert(result.error || 'Failed to generate report');
      }
    } catch (error) {
      console.error('Failed to generate report:', error);
    }
    setGenerating(false);
  };

  const viewReport = async (id: string) => {
    try {
      const response = await nexusAPI.getReport(id);
      if (response.success) {
        setSelectedReport(response.data);
      }
    } catch (error) {
      console.error('Failed to load report:', error);
    }
  };

  const downloadReport = async (id: string, reportFormat: string) => {
    try {
      const content = await nexusAPI.getFormattedReport(id, reportFormat as any);
      
      const blob = new Blob([content], { 
        type: reportFormat === 'html' ? 'text/html' : 'text/plain' 
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-${id}.${reportFormat === 'markdown' ? 'md' : reportFormat}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to download report:', error);
    }
  };

  const deleteReport = async (id: string) => {
    if (!confirm('Delete this report?')) return;
    
    try {
      await nexusAPI.deleteReport(id);
      await loadReports();
      if (selectedReport?.id === id) {
        setSelectedReport(null);
      }
    } catch (error) {
      console.error('Failed to delete report:', error);
    }
  };

  return (
    <div className="reports-container">
      <div className="reports-header">
        <div className="logo">
          <span className="logo-text">NEXUS</span>
          <span className="logo-ai">AI</span>
        </div>
        <h1>Reports</h1>
      </div>

      <div className="reports-content">
        {/* Generate Report Section */}
        <div className="generate-section">
          <h2>Generate New Report</h2>
          <div className="generate-form">
            <div className="form-group">
              <label>Data Source</label>
              <select 
                value={dataSourceId} 
                onChange={(e) => setDataSourceId(e.target.value)}
              >
                {dataSources.length === 0 ? (
                  <option value="">No data sources</option>
                ) : (
                  dataSources.map(ds => (
                    <option key={ds.id} value={ds.id}>{ds.name}</option>
                  ))
                )}
              </select>
            </div>

            <div className="form-group">
              <label>What would you like to know?</label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g., Show me total sales this month, or What are the top 10 customers?"
                rows={3}
              />
            </div>

            <div className="form-group">
              <label>Format</label>
              <select 
                value={format} 
                onChange={(e) => setFormat(e.target.value as any)}
              >
                <option value="markdown">Markdown</option>
                <option value="html">HTML</option>
                <option value="json">JSON</option>
              </select>
            </div>

            <button 
              className="btn-generate"
              onClick={generateReport}
              disabled={generating || !prompt.trim() || !dataSourceId}
            >
              {generating ? 'Generating...' : 'Generate Report'}
            </button>
          </div>
        </div>

        {/* Reports List */}
        <div className="reports-list">
          <h2>Your Reports</h2>
          
          {loading ? (
            <p className="loading">Loading...</p>
          ) : reports.length === 0 ? (
            <p className="empty">No reports yet. Generate one above!</p>
          ) : (
            <ul className="report-items">
              {reports.map(report => (
                <li key={report.id} className="report-item">
                  <div 
                    className="report-info"
                    onClick={() => viewReport(report.id)}
                  >
                    <span className={`status ${report.hasError ? 'error' : 'success'}`}></span>
                    <span className="report-name">{report.name}</span>
                    <span className="report-date">
                      {new Date(report.generatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="report-actions">
                    <button 
                      className="btn-icon" 
                      onClick={() => downloadReport(report.id, 'markdown')}
                      title="Download MD"
                    >
                      ↓
                    </button>
                    <button 
                      className="btn-icon" 
                      onClick={() => downloadReport(report.id, 'html')}
                      title="Download HTML"
                    >
                      HTML
                    </button>
                    <button 
                      className="btn-icon delete" 
                      onClick={() => deleteReport(report.id)}
                      title="Delete"
                    >
                      ×
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Report Preview */}
        {selectedReport && (
          <div className="report-preview">
            <div className="preview-header">
              <h2>{selectedReport.name}</h2>
              <span className="meta">
                Generated: {new Date(selectedReport.generatedAt).toLocaleString()} | 
                Time: {selectedReport.executionTimeMs}ms
              </span>
            </div>
            
            <div className="preview-content">
              {selectedReport.sections.map((section, idx) => (
                <div key={idx} className="report-section">
                  <h3>{section.title}</h3>
                  {section.content && (
                    <div 
                      className="section-content"
                      dangerouslySetInnerHTML={{ 
                        __html: section.content
                          .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                          .replace(/\n/g, '<br>')
                          .replace(/\|/g, '&nbsp;')
                      }} 
                    />
                  )}
                  
                  {section.summary && Object.keys(section.summary).length > 0 && (
                    <div className="summary-stats">
                      <h4>Statistics</h4>
                      <ul>
                        {Object.entries(section.summary).map(([key, value]) => (
                          <li key={key}>
                            <span className="stat-key">{key}</span>
                            <span className="stat-value">{Number(value).toLocaleString()}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        .reports-container {
          min-height: 100vh;
          background: #0a0a0a;
          color: #e5e5e5;
        }

        .reports-header {
          display: flex;
          align-items: center;
          gap: 24px;
          padding: 20px 32px;
          border-bottom: 1px solid #1a1a1a;
        }

        .logo {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .logo-text {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 20px;
          font-weight: 700;
          color: #fff;
        }

        .logo-ai {
          font-size: 12px;
          font-weight: 600;
          color: #667eea;
          background: rgba(102, 126, 234, 0.1);
          padding: 2px 6px;
          border-radius: 4px;
        }

        .reports-header h1 {
          font-size: 24px;
          font-weight: 600;
          margin: 0;
        }

        .reports-content {
          display: grid;
          grid-template-columns: 350px 1fr;
          gap: 24px;
          padding: 24px 32px;
          max-width: 1400px;
          margin: 0 auto;
        }

        .generate-section, .reports-list {
          background: #111;
          border-radius: 16px;
          padding: 24px;
          border: 1px solid #222;
        }

        .generate-section h2, .reports-list h2 {
          font-size: 18px;
          margin: 0 0 20px 0;
          color: #fff;
        }

        .form-group {
          margin-bottom: 16px;
        }

        .form-group label {
          display: block;
          font-size: 13px;
          color: #888;
          margin-bottom: 8px;
        }

        .form-group select,
        .form-group textarea,
        .form-group input {
          width: 100%;
          padding: 12px;
          background: #0a0a0a;
          border: 1px solid #222;
          border-radius: 8px;
          color: #e5e5e5;
          font-size: 14px;
        }

        .form-group textarea {
          resize: vertical;
          min-height: 80px;
        }

        .btn-generate {
          width: 100%;
          padding: 14px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border: none;
          border-radius: 8px;
          color: white;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          transition: opacity 0.2s;
        }

        .btn-generate:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .loading, .empty {
          color: #666;
          text-align: center;
          padding: 40px 0;
        }

        .report-items {
          list-style: none;
          padding: 0;
          margin: 0;
        }

        .report-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px;
          border-radius: 8px;
          transition: background 0.2s;
        }

        .report-item:hover {
          background: #1a1a1a;
        }

        .report-info {
          display: flex;
          align-items: center;
          gap: 12px;
          cursor: pointer;
          flex: 1;
        }

        .status {
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }

        .status.success {
          background: #22c55e;
        }

        .status.error {
          background: #ef4444;
        }

        .report-name {
          font-size: 14px;
          color: #e5e5e5;
        }

        .report-date {
          font-size: 12px;
          color: #666;
        }

        .report-actions {
          display: flex;
          gap: 8px;
        }

        .btn-icon {
          padding: 6px 10px;
          background: #222;
          border: none;
          border-radius: 6px;
          color: #888;
          font-size: 12px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .btn-icon:hover {
          background: #333;
          color: #fff;
        }

        .btn-icon.delete:hover {
          background: #ef4444;
          color: #fff;
        }

        .report-preview {
          grid-column: 1 / -1;
          background: #111;
          border-radius: 16px;
          padding: 24px;
          border: 1px solid #222;
          margin-top: 24px;
        }

        .preview-header {
          margin-bottom: 24px;
        }

        .preview-header h2 {
          font-size: 20px;
          margin: 0 0 8px 0;
          color: #fff;
        }

        .preview-header .meta {
          font-size: 13px;
          color: #666;
        }

        .report-section {
          margin-bottom: 32px;
          padding-bottom: 24px;
          border-bottom: 1px solid #222;
        }

        .report-section:last-child {
          border-bottom: none;
          margin-bottom: 0;
        }

        .report-section h3 {
          font-size: 16px;
          color: #667eea;
          margin: 0 0 16px 0;
        }

        .section-content {
          font-size: 14px;
          line-height: 1.8;
          color: #ccc;
        }

        .summary-stats {
          margin-top: 16px;
          padding: 16px;
          background: #0a0a0a;
          border-radius: 8px;
        }

        .summary-stats h4 {
          font-size: 13px;
          color: #888;
          margin: 0 0 12px 0;
        }

        .summary-stats ul {
          list-style: none;
          padding: 0;
          margin: 0;
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
          gap: 12px;
        }

        .summary-stats li {
          display: flex;
          justify-content: space-between;
          font-size: 13px;
        }

        .stat-key {
          color: #888;
        }

        .stat-value {
          color: #fff;
          font-weight: 600;
        }
      `}</style>
    </div>
  );
}
