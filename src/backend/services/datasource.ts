/**
 * NEXUS AI - Data Source Service
 * Service layer for managing data sources and queries
 */

import { ConnectorManager } from '../connectors';
import { 
  ConnectorConfig, 
  QueryResult, 
  DataSourceSchema,
  ConnectionStatus,
  DataSourceType,
} from '../types';

const manager = ConnectorManager.getInstance();

export class DataSourceService {
  /**
   * Add a new data source
   */
  async addDataSource(
    name: string,
    type: DataSourceType,
    config: Record<string, unknown>
  ): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      let connectorConfig: ConnectorConfig;

      switch (type) {
        case 'rest_api':
          connectorConfig = manager.createRESTConnector(
            name,
            config.baseUrl as string,
            config.auth as RESTConnectorConfig['config']['auth']
          );
          break;
        case 'csv_upload':
          // For CSV, we need content
          const content = config.content as string;
          const filename = config.filename as string || 'upload.csv';
          connectorConfig = manager.createCSVConnector(name, content, filename);
          break;
        default:
          return { success: false, error: `Unsupported type: ${type}` };
      }

      const connector = await manager.createConnector(connectorConfig);
      await connector.connect();

      return { success: true, id: connectorConfig.id };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to add data source' 
      };
    }
  }

  /**
   * Get all data sources
   */
  getDataSources(): Array<{
    id: string;
    name: string;
    type: DataSourceType;
    status: ConnectionStatus;
  }> {
    const ids = manager.getAllConnectorIds();
    return ids.map(id => {
      const connector = manager.getConnector(id);
      return {
        id,
        name: connector?.name || 'Unknown',
        type: connector?.type as DataSourceType || 'rest_api',
        status: connector?.status || 'disconnected',
      };
    });
  }

  /**
   * Get a specific data source
   */
  getDataSource(id: string): {
    id: string;
    name: string;
    type: DataSourceType;
    status: ConnectionStatus;
    schema?: DataSourceSchema;
  } | null {
    const connector = manager.getConnector(id);
    if (!connector) return null;

    return {
      id,
      name: connector.name,
      type: connector.type as DataSourceType,
      status: connector.status,
    };
  }

  /**
   * Remove a data source
   */
  async removeDataSource(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      await manager.removeConnector(id);
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to remove data source' 
      };
    }
  }

  /**
   * Test connection to a data source
   */
  async testConnection(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const connector = manager.getConnector(id);
      if (!connector) {
        return { success: false, error: 'Data source not found' };
      }

      if (connector.isConnected()) {
        return { success: true };
      }

      const connected = await connector.connect();
      return { success: connected };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Connection test failed' 
      };
    }
  }

  /**
   * Query a data source
   */
  async query(id: string, queryString: string): Promise<QueryResult> {
    return manager.query(id, queryString);
  }

  /**
   * Get schema from a data source
   */
  async getSchema(id: string): Promise<DataSourceSchema | null> {
    try {
      return await manager.getSchema(id);
    } catch (error) {
      return null;
    }
  }
}

// Import RESTConnectorConfig for type
import { RESTConnectorConfig } from '../types';

export default DataSourceService;
