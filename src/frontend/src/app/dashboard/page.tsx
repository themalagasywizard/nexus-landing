'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { nexusAPI, DataSource, QueryResult } from '../lib/api';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isHtml?: boolean;
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: "Hi! I'm NEXUS AI. Ask me anything about your data — sales, customers, reports, anything you need.\n\nTo get started, you'll need to connect a data source. Would you like to:\n\n1. **Upload a CSV file** - Upload your spreadsheet or export\n2. **Connect a REST API** - Connect to your existing API\n3. **Use sample data** - Try it out with demo data\n\nWhich would you like to use?",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [dataSources, setDataSources] = useState<DataSource[]>([]);
  const [showDataSourcePanel, setShowDataSourcePanel] = useState(false);
  const [newDataSourceType, setNewDataSourceType] = useState<string>('csv');
  const [newDataSourceName, setNewDataSourceName] = useState('');
  const [newDataSourceUrl, setNewDataSourceUrl] = useState('');
  const [csvFile, setCsvFile] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load data sources on mount
  useEffect(() => {
    loadDataSources();
  }, []);

  const loadDataSources = async () => {
    try {
      const response = await nexusAPI.getDataSources();
      if (response.success) {
        setDataSources(response.data);
      }
    } catch (error) {
      console.error('Failed to load data sources:', error);
    }
  };

  const addDataSource = async () => {
    if (!newDataSourceName.trim()) return;

    setIsLoading(true);
    try {
      let config: Record<string, unknown> = {};
      
      if (newDataSourceType === 'rest_api') {
        config = {
          baseUrl: newDataSourceUrl,
          auth: { type: 'none' }
        };
      } else if (newDataSourceType === 'csv' && csvFile) {
        config = {
          content: csvFile,
          filename: 'upload.csv'
        };
      }

      const result = await nexusAPI.addDataSource(
        newDataSourceName,
        newDataSourceType === 'rest_api' ? 'rest_api' : 'csv_upload',
        config
      );

      if (result.success) {
        await loadDataSources();
        setNewDataSourceName('');
        setNewDataSourceUrl('');
        setCsvFile(null);
        setShowDataSourcePanel(false);
        
        addAssistantMessage(`✅ Successfully connected "${newDataSourceName}"! You can now ask me questions about your data.`);
      } else {
        addAssistantMessage(`❌ Failed to connect: ${result.error}`);
      }
    } catch (error) {
      addAssistantMessage(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
    setIsLoading(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setCsvFile(event.target?.result as string);
      };
      reader.readAsText(file);
    }
  };

  const addAssistantMessage = (content: string, isHtml?: boolean) => {
    const message: Message = {
      id: Date.now().toString(),
      role: 'assistant',
      content,
      timestamp: new Date(),
      isHtml
    };
    setMessages(prev => [...prev, message]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // If we have data sources, query them
      if (dataSources.length > 0) {
        const ds = dataSources[0]; // Use first data source for now
        const result: QueryResult = await nexusAPI.query(ds.id, input);
        
        if (result.success) {
          let responseText = '';
          
          if (Array.isArray(result.data) && result.data.length > 0) {
            // Format as readable table or list
            const data = result.data;
            if (typeof data[0] === 'object') {
              // It's an array of objects - format as table
              const rows = data.slice(0, 10); // Limit to 10 rows
              const keys = Object.keys(rows[0] as object);
              
              responseText = `📊 Found ${result.rowsAffected || data.length} results:\n\n`;
              
              // Header
              responseText += keys.map(k => `**${k}**`).join(' | ') + '\n';
              responseText += keys.map(() => '---').join(' | ') + '\n';
              
              // Rows
              rows.forEach((row: unknown) => {
                const obj = row as Record<string, unknown>;
                responseText += keys.map(k => String(obj[k] ?? '')).join(' | ') + '\n';
              });
              
              if (data.length > 10) {
                responseText += `\n*... and ${data.length - 10} more rows*`;
              }
            } else {
              responseText = `📊 Results:\n${data.join('\n')}`;
            }
          } else if (result.data && typeof result.data === 'object') {
            // Single object result
            const obj = result.data as Record<string, unknown>;
            responseText = '📊 Result:\n\n';
            Object.entries(obj).forEach(([key, value]) => {
              responseText += `**${key}**: ${value}\n`;
            });
          } else {
            responseText = `📊 ${JSON.stringify(result.data, null, 2)}`;
          }
          
          addAssistantMessage(responseText);
        } else {
          addAssistantMessage(`❌ Query error: ${result.error}`);
        }
      } else {
        // No data sources - prompt to add one
        addAssistantMessage("I don't have any data sources connected yet. Please connect a data source first to query your data.");
      }
    } catch (error) {
      addAssistantMessage(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    setIsLoading(false);
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div className="logo">
          <span className="logo-text">NEXUS</span>
          <span className="logo-ai">AI</span>
        </div>
        <div className="header-actions">
          <button 
            className="icon-btn" 
            onClick={() => router.push('/reports')}
            title="Reports"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/>
              <line x1="16" y1="17" x2="8" y2="17"/>
              <polyline points="10 9 9 9 8 9"/>
            </svg>
          </button>
          <button 
            className="icon-btn" 
            onClick={() => setShowDataSourcePanel(!showDataSourcePanel)}
            title="Data Sources"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <ellipse cx="12" cy="5" rx="9" ry="3"/>
              <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/>
              <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Data Source Panel */}
      {showDataSourcePanel && (
        <div className="data-source-panel">
          <div className="panel-header">
            <h3>Data Sources</h3>
            <button className="close-btn" onClick={() => setShowDataSourcePanel(false)}>×</button>
          </div>
          
          <div className="panel-content">
            {dataSources.length === 0 ? (
              <p className="no-sources">No data sources connected</p>
            ) : (
              <ul className="source-list">
                {dataSources.map(ds => (
                  <li key={ds.id} className="source-item">
                    <span className={`status-dot ${ds.status}`}></span>
                    <span className="source-name">{ds.name}</span>
                    <span className="source-type">{ds.type}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="add-source-form">
              <h4>Add New Source</h4>
              <div className="form-row">
                <select 
                  value={newDataSourceType} 
                  onChange={(e) => setNewDataSourceType(e.target.value)}
                >
                  <option value="csv">CSV Upload</option>
                  <option value="rest_api">REST API</option>
                </select>
              </div>
              
              <div className="form-row">
                <input
                  type="text"
                  placeholder="Data source name"
                  value={newDataSourceName}
                  onChange={(e) => setNewDataSourceName(e.target.value)}
                />
              </div>

              {newDataSourceType === 'rest_api' && (
                <div className="form-row">
                  <input
                    type="url"
                    placeholder="API Base URL (e.g., https://api.example.com)"
                    value={newDataSourceUrl}
                    onChange={(e) => setNewDataSourceUrl(e.target.value)}
                  />
                </div>
              )}

              {newDataSourceType === 'csv' && (
                <div className="form-row">
                  <input
                    type="file"
                    accept=".csv,.tsv,.txt"
                    onChange={handleFileUpload}
                  />
                </div>
              )}

              <button 
                className="btn-primary"
                onClick={addDataSource}
                disabled={isLoading || !newDataSourceName.trim() || (newDataSourceType === 'csv' && !csvFile)}
              >
                {isLoading ? 'Connecting...' : 'Connect'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="chat-messages">
        {messages.map((message) => (
          <div key={message.id} className={`message ${message.role}`}>
            <div className="message-avatar">
              {message.role === 'assistant' ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                  <path d="M2 17l10 5 10-5"/>
                  <path d="M2 12l10 5 10-5"/>
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="8" r="4"/>
                  <path d="M20 21a8 8 0 1 0-16 0"/>
                </svg>
              )}
            </div>
            <div className="message-content">
              {message.isHtml ? (
                <div dangerouslySetInnerHTML={{ __html: message.content }} />
              ) : (
                <p style={{ whiteSpace: 'pre-wrap' }}>{message.content}</p>
              )}
              <span className="message-time">
                {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="message assistant">
            <div className="message-avatar">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                <path d="M2 17l10 5 10-5"/>
                <path d="M2 12l10 5 10-5"/>
              </svg>
            </div>
            <div className="message-content">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input" onSubmit={handleSubmit}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={dataSources.length > 0 ? "Ask about your data..." : "Connect a data source first..."}
          disabled={isLoading}
        />
        <button type="submit" disabled={isLoading || !input.trim()}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 2L11 13"/>
            <path d="M22 2l-7 20-4-9-9-4 20-7z"/>
          </svg>
        </button>
      </form>

      <style jsx>{`
        .chat-container {
          display: flex;
          flex-direction: column;
          height: 100vh;
          background: #0a0a0a;
        }

        .chat-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 24px;
          border-bottom: 1px solid #1a1a1a;
          background: #0a0a0a;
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

        .header-actions {
          display: flex;
          gap: 8px;
        }

        .icon-btn {
          width: 40px;
          height: 40px;
          background: transparent;
          border: 1px solid #222;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          color: #666;
          transition: all 0.2s;
        }

        .icon-btn:hover {
          background: #111;
          border-color: #333;
          color: #fff;
        }

        .icon-btn svg {
          width: 18px;
          height: 18px;
        }

        /* Data Source Panel */
        .data-source-panel {
          background: #111;
          border-bottom: 1px solid #222;
          max-height: 300px;
          overflow-y: auto;
        }

        .panel-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 24px;
          border-bottom: 1px solid #222;
        }

        .panel-header h3 {
          margin: 0;
          font-size: 14px;
          color: #fff;
        }

        .close-btn {
          background: none;
          border: none;
          color: #666;
          font-size: 24px;
          cursor: pointer;
          line-height: 1;
        }

        .close-btn:hover {
          color: #fff;
        }

        .panel-content {
          padding: 16px 24px;
        }

        .no-sources {
          color: #666;
          font-size: 14px;
          margin-bottom: 16px;
        }

        .source-list {
          list-style: none;
          padding: 0;
          margin: 0 0 16px 0;
        }

        .source-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 0;
          border-bottom: 1px solid #1a1a1a;
        }

        .status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #666;
        }

        .status-dot.connected {
          background: #22c55e;
        }

        .status-dot.error {
          background: #ef4444;
        }

        .source-name {
          flex: 1;
          color: #e5e5e5;
          font-size: 14px;
        }

        .source-type {
          color: #666;
          font-size: 12px;
        }

        .add-source-form {
          background: #0a0a0a;
          padding: 16px;
          border-radius: 8px;
        }

        .add-source-form h4 {
          margin: 0 0 12px 0;
          color: #fff;
          font-size: 14px;
        }

        .form-row {
          margin-bottom: 12px;
        }

        .form-row input,
        .form-row select {
          width: 100%;
          padding: 10px 12px;
          background: #111;
          border: 1px solid #222;
          border-radius: 8px;
          color: #e5e5e5;
          font-size: 14px;
        }

        .form-row input:focus,
        .form-row select:focus {
          outline: none;
          border-color: #667eea;
        }

        .btn-primary {
          width: 100%;
          padding: 10px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border: none;
          border-radius: 8px;
          color: white;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: opacity 0.2s;
        }

        .btn-primary:hover:not(:disabled) {
          opacity: 0.9;
        }

        .btn-primary:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .chat-messages {
          flex: 1;
          overflow-y: auto;
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .message {
          display: flex;
          gap: 12px;
          max-width: 85%;
        }

        .message.user {
          align-self: flex-end;
          flex-direction: row-reverse;
        }

        .message-avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .message-avatar svg {
          width: 18px;
          height: 18px;
        }

        .message.assistant .message-avatar {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }

        .message.user .message-avatar {
          background: #1a1a1a;
          border: 1px solid #333;
        }

        .message-content {
          background: #111;
          border-radius: 16px;
          padding: 14px 18px;
          border: 1px solid #222;
        }

        .message.user .message-content {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border: none;
        }

        .message-content p {
          margin: 0;
          line-height: 1.6;
          color: #e5e5e5;
        }

        .message-time {
          display: block;
          font-size: 11px;
          color: #666;
          margin-top: 6px;
        }

        .message.user .message-time {
          color: rgba(255,255,255,0.6);
        }

        .typing-indicator {
          display: flex;
          gap: 4px;
          padding: 8px 0;
        }

        .typing-indicator span {
          width: 8px;
          height: 8px;
          background: #667eea;
          border-radius: 50%;
          animation: typing 1.4s infinite;
        }

        .typing-indicator span:nth-child(2) {
          animation-delay: 0.2s;
        }

        .typing-indicator span:nth-child(3) {
          animation-delay: 0.4s;
        }

        @keyframes typing {
          0%, 60%, 100% { opacity: 0.3; transform: translateY(0); }
          30% { opacity: 1; transform: translateY(-4px); }
        }

        .chat-input {
          display: flex;
          gap: 12px;
          padding: 20px 24px;
          background: #0a0a0a;
          border-top: 1px solid #1a1a1a;
        }

        .chat-input input {
          flex: 1;
          background: #111;
          border: 1px solid #222;
          border-radius: 12px;
          padding: 14px 18px;
          color: #e5e5e5;
          font-size: 15px;
          outline: none;
          transition: border-color 0.2s;
        }

        .chat-input input:focus {
          border-color: #667eea;
        }

        .chat-input input::placeholder {
          color: #555;
        }

        .chat-input button {
          width: 48px;
          height: 48px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border: none;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: transform 0.2s, opacity 0.2s;
        }

        .chat-input button:hover:not(:disabled) {
          transform: scale(1.05);
        }

        .chat-input button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .chat-input button svg {
          width: 20px;
          height: 20px;
          color: white;
        }
      `}</style>
    </div>
  );
}
