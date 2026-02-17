/**
 * NEXUS AI - Connector Types
 * Type definitions for the API connector system
 */

// Supported data source types
export type DataSourceType = 
  | 'rest_api'
  | 'graphql'
  | 'postgresql'
  | 'mysql'
  | 'mongodb'
  | 'google_sheets'
  | 'csv_upload';

// Connection status
export type ConnectionStatus = 
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'error';

// Base configuration for any data source
export interface DataSourceConfig {
  id: string;
  name: string;
  type: DataSourceType;
  status: ConnectionStatus;
  createdAt: Date;
  lastSyncAt?: Date;
  metadata?: Record<string, unknown>;
}

// REST API configuration
export interface RESTConnectorConfig extends DataSourceConfig {
  type: 'rest_api';
  config: {
    baseUrl: string;
    auth: {
      type: 'none' | 'basic' | 'bearer' | 'api_key';
      credentials?: {
        username?: string;
        password?: string;
        token?: string;
        apiKey?: string;
        apiKeyHeader?: string;
      };
    };
    headers?: Record<string, string>;
    timeout?: number;
  };
}

// GraphQL configuration
export interface GraphQLConnectorConfig extends DataSourceConfig {
  type: 'graphql';
  config: {
    endpoint: string;
    auth: {
      type: 'none' | 'bearer' | 'api_key';
      token?: string;
    };
    headers?: Record<string, string>;
    timeout?: number;
  };
}

// Database configuration
export interface DatabaseConnectorConfig extends DataSourceConfig {
  type: 'postgresql' | 'mysql' | 'mongodb';
  config: {
    host: string;
    port: number;
    database: string;
    username: string;
    password: string;
    ssl?: boolean;
  };
}

// Google Sheets configuration
export interface GoogleSheetsConfig extends DataSourceConfig {
  type: 'google_sheets';
  config: {
    spreadsheetId: string;
    sheetName?: string;
    credentials: {
      type: 'service_account' | 'oauth';
      // OAuth or service account credentials would be stored securely
    };
  };
}

// CSV Upload configuration
export interface CSVConfig extends DataSourceConfig {
  type: 'csv_upload';
  config: {
    filename: string;
    columns: string[];
    rowCount: number;
    delimiter: string;
  };
}

// Unified connector config type
export type ConnectorConfig = 
  | RESTConnectorConfig 
  | GraphQLConnectorConfig 
  | DatabaseConnectorConfig 
  | GoogleSheetsConfig 
  | CSVConfig;

// Query result from any connector
export interface QueryResult {
  success: boolean;
  data?: unknown;
  error?: string;
  rowsAffected?: number;
  executionTimeMs: number;
  source: string;
}

// Schema information for a data source
export interface DataSourceSchema {
  sourceId: string;
  tables?: {
    name: string;
    columns: {
      name: string;
      type: string;
      nullable: boolean;
    }[];
  }[];
  endpoints?: {
    path: string;
    method: string;
    description?: string;
  }[];
  fields?: {
    name: string;
    type: string;
    description?: string;
  }[];
}

// Connector capabilities
export interface ConnectorCapabilities {
  canQuery: boolean;
  canStream: boolean;
  supportsSchema: boolean;
  supportsTransactions: boolean;
  maxBatchSize?: number;
}
