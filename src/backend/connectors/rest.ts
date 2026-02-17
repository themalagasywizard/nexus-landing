/**
 * NEXUS AI - REST API Connector
 * Connects to REST APIs with various authentication methods
 */

import { BaseConnector } from './base';
import { 
  RESTConnectorConfig, 
  QueryResult, 
  DataSourceSchema,
  ConnectionStatus 
} from '../types';

export class RESTConnector extends BaseConnector {
  private baseUrl: string;
  private auth: RESTConnectorConfig['config']['auth'];
  private customHeaders: Record<string, string>;
  private timeout: number;

  constructor(config: RESTConnectorConfig) {
    super(config);
    this.baseUrl = config.config.baseUrl;
    this.auth = config.config.auth;
    this.customHeaders = config.config.headers || {};
    this.timeout = config.config.timeout || 30000;
  }

  async connect(): Promise<boolean> {
    try {
      this.updateStatus('connecting');
      
      // Test connection with a simple GET request
      const response = await this.makeRequest('GET', '/');
      this.connected = response.success;
      this.updateStatus(response.success ? 'connected' : 'error');
      
      return this.connected;
    } catch (error) {
      this.updateStatus('error');
      this.connected = false;
      return false;
    }
  }

  async disconnect(): Promise<void> {
    this.connected = false;
    this.updateStatus('disconnected');
  }

  async query(requestPath: string): Promise<QueryResult> {
    const startTime = Date.now();
    
    try {
      // Parse the request - format: "GET /endpoint" or just "/endpoint"
      const parts = requestPath.trim().split(' ');
      let method = 'GET';
      let path = requestPath;
      
      if (parts.length >= 2 && ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].includes(parts[0].toUpperCase())) {
        method = parts[0].toUpperCase();
        path = parts[1];
      }
      
      const result = await this.makeRequest(method, path);
      result.executionTimeMs = Date.now() - startTime;
      return result;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        executionTimeMs: Date.now() - startTime,
        source: this.config.id,
      };
    }
  }

  async getSchema(): Promise<DataSourceSchema> {
    // For REST APIs, schema is dynamic - we can try to infer from a /schema endpoint
    // or return a basic schema
    return {
      sourceId: this.config.id,
      endpoints: [
        { path: '/*', method: 'GET', description: 'GET endpoints' },
        { path: '/*', method: 'POST', description: 'POST endpoints' },
      ],
    };
  }

  private async makeRequest(
    method: string, 
    path: string, 
    body?: unknown
  ): Promise<QueryResult> {
    const url = `${this.baseUrl.replace(/\/$/, '')}${path}`;
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...this.customHeaders,
    };

    // Add authentication headers
    switch (this.auth.type) {
      case 'basic':
        if (this.auth.credentials?.username && this.auth.credentials?.password) {
          const credentials = Buffer.from(
            `${this.auth.credentials.username}:${this.auth.credentials.password}`
          ).toString('base64');
          headers['Authorization'] = `Basic ${credentials}`;
        }
        break;
      case 'bearer':
        if (this.auth.credentials?.token) {
          headers['Authorization'] = `Bearer ${this.auth.credentials.token}`;
        }
        break;
      case 'api_key':
        if (this.auth.credentials?.apiKey) {
          const headerName = this.auth.credentials.apiKeyHeader || 'X-API-Key';
          headers[headerName] = this.auth.credentials.apiKey;
        }
        break;
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const contentType = response.headers.get('content-type');
      let data: unknown;
      
      if (contentType?.includes('application/json')) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      if (!response.ok) {
        return {
          success: false,
          data,
          error: `HTTP ${response.status}: ${response.statusText}`,
          executionTimeMs: 0,
          source: this.config.id,
        };
      }

      return {
        success: true,
        data,
        executionTimeMs: 0,
        source: this.config.id,
      };
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          return {
            success: false,
            error: `Request timeout after ${this.timeout}ms`,
            executionTimeMs: 0,
            source: this.config.id,
          };
        }
        return {
          success: false,
          error: error.message,
          executionTimeMs: 0,
          source: this.config.id,
        };
      }
      return {
        success: false,
        error: 'Unknown error occurred',
        executionTimeMs: 0,
        source: this.config.id,
      };
    }
  }
}
