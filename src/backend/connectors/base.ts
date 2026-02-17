/**
 * NEXUS AI - Base Connector Interface
 * Abstract base class for all data connectors
 */

import { 
  ConnectorConfig, 
  QueryResult, 
  DataSourceSchema, 
  ConnectorCapabilities,
  ConnectionStatus 
} from '../types';

export abstract class BaseConnector {
  protected config: ConnectorConfig;
  protected connected: boolean = false;

  constructor(config: ConnectorConfig) {
    this.config = config;
  }

  abstract connect(): Promise<boolean>;
  abstract disconnect(): Promise<void>;
  abstract query(sql: string): Promise<QueryResult>;
  abstract getSchema(): Promise<DataSourceSchema>;

  get capabilities(): ConnectorCapabilities {
    return {
      canQuery: true,
      canStream: false,
      supportsSchema: true,
      supportsTransactions: false,
    };
  }

  get id(): string {
    return this.config.id;
  }

  get name(): string {
    return this.config.name;
  }

  get type(): string {
    return this.config.type;
  }

  get status(): ConnectionStatus {
    return this.config.status;
  }

  isConnected(): boolean {
    return this.connected;
  }

  protected updateStatus(status: ConnectionStatus): void {
    this.config.status = status;
  }

  protected createResult(
    success: boolean, 
    data?: unknown, 
    error?: string,
    rowsAffected?: number
  ): QueryResult {
    return {
      success,
      data,
      error,
      rowsAffected,
      executionTimeMs: 0,
      source: this.config.id,
    };
  }
}
