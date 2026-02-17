/**
 * NEXUS AI - Connector Manager
 * Factory and manager for all data connectors
 */

import { BaseConnector } from './base';
import { RESTConnector } from './rest';
import { CSVConnector } from './csv';
import { 
  ConnectorConfig, 
  DataSourceType,
  QueryResult,
  DataSourceSchema,
  ConnectionStatus,
  RESTConnectorConfig,
  CSVConfig,
} from '../types';

export class ConnectorManager {
  private connectors: Map<string, BaseConnector> = new Map();
  private static instance: ConnectorManager;

  private constructor() {}

  static getInstance(): ConnectorManager {
    if (!ConnectorManager.instance) {
      ConnectorManager.instance = new ConnectorManager();
    }
    return ConnectorManager.instance;
  }

  /**
   * Create a new connector based on configuration
   */
  async createConnector(config: ConnectorConfig): Promise<BaseConnector> {
    let connector: BaseConnector;

    switch (config.type) {
      case 'rest_api':
        connector = new RESTConnector(config as RESTConnectorConfig);
        break;
      case 'graphql':
        // GraphQL connector - can extend REST with different query handling
        connector = new RESTConnector(config as RESTConnectorConfig);
        break;
      case 'csv_upload':
        connector = new CSVConnector(config as CSVConfig);
        break;
      case 'postgresql':
      case 'mysql':
      case 'mongodb':
        // Database connectors - would require database drivers
        // Placeholder for now
        throw new Error(`${config.type} connector not yet implemented`);
      case 'google_sheets':
        // Google Sheets connector - would require Google API
        throw new Error('Google Sheets connector not yet implemented');
      default:
        throw new Error(`Unknown connector type: ${config.type}`);
    }

    this.connectors.set(config.id, connector);
    return connector;
  }

  /**
   * Get a connector by ID
   */
  getConnector(id: string): BaseConnector | undefined {
    return this.connectors.get(id);
  }

  /**
   * Get all connector IDs
   */
  getAllConnectorIds(): string[] {
    return Array.from(this.connectors.keys());
  }

  /**
   * Connect to a data source
   */
  async connect(id: string): Promise<boolean> {
    const connector = this.connectors.get(id);
    if (!connector) {
      throw new Error(`Connector not found: ${id}`);
    }
    return connector.connect();
  }

  /**
   * Disconnect from a data source
   */
  async disconnect(id: string): Promise<void> {
    const connector = this.connectors.get(id);
    if (!connector) {
      throw new Error(`Connector not found: ${id}`);
    }
    await connector.disconnect();
  }

  /**
   * Execute a query against a data source
   */
  async query(connectorId: string, query: string): Promise<QueryResult> {
    const connector = this.connectors.get(connectorId);
    if (!connector) {
      return {
        success: false,
        error: `Connector not found: ${connectorId}`,
        executionTimeMs: 0,
        source: connectorId,
      };
    }

    if (!connector.isConnected()) {
      await connector.connect();
    }

    return connector.query(query);
  }

  /**
   * Get schema from a data source
   */
  async getSchema(connectorId: string): Promise<DataSourceSchema> {
    const connector = this.connectors.get(connectorId);
    if (!connector) {
      throw new Error(`Connector not found: ${connectorId}`);
    }

    if (!connector.isConnected()) {
      await connector.connect();
    }

    return connector.getSchema();
  }

  /**
   * Remove a connector
   */
  async removeConnector(id: string): Promise<void> {
    const connector = this.connectors.get(id);
    if (connector) {
      if (connector.isConnected()) {
        await connector.disconnect();
      }
      this.connectors.delete(id);
    }
  }

  /**
   * Get connection status for all connectors
   */
  getAllStatuses(): Map<string, ConnectionStatus> {
    const statuses = new Map<string, ConnectionStatus>();
    this.connectors.forEach((connector, id) => {
      statuses.set(id, connector.status);
    });
    return statuses;
  }

  /**
   * Create a REST API connector with configuration
   */
  createRESTConnector(
    name: string,
    baseUrl: string,
    auth: RESTConnectorConfig['config']['auth']
  ): RESTConnectorConfig {
    const config: RESTConnectorConfig = {
      id: `rest_${Date.now()}`,
      name,
      type: 'rest_api',
      status: 'disconnected',
      createdAt: new Date(),
      config: {
        baseUrl,
        auth,
        timeout: 30000,
      },
    };
    return config;
  }

  /**
   * Create a CSV connector from uploaded content
   */
  createCSVConnector(name: string, content: string, filename: string): CSVConfig {
    // First create a basic config
    const config: CSVConfig = {
      id: `csv_${Date.now()}`,
      name,
      type: 'csv_upload',
      status: 'disconnected',
      createdAt: new Date(),
      config: {
        filename,
        columns: [],
        rowCount: 0,
        delimiter: ',',
      },
    };

    // Parse the CSV to get column info
    const lines = content.trim().split('\n');
    if (lines.length > 0) {
      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
      config.config.columns = headers;
      config.config.rowCount = Math.max(0, lines.length - 1);
    }

    return config;
  }
}

export default ConnectorManager;
