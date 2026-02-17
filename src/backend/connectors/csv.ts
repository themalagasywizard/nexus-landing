/**
 * NEXUS AI - CSV Connector
 * Handles CSV file uploads and parsing
 */

import { BaseConnector } from './base';
import { 
  CSVConfig, 
  QueryResult, 
  DataSourceSchema,
  ConnectionStatus 
} from '../types';

interface CSVRow {
  [key: string]: string | number | boolean | null;
}

export class CSVConnector extends BaseConnector {
  private data: CSVRow[] = [];
  private columns: string[] = [];

  constructor(config: CSVConfig) {
    super(config);
    this.columns = config.config.columns;
  }

  async connect(): Promise<boolean> {
    try {
      this.updateStatus('connecting');
      // For CSV, "connection" is essentially loading the data
      // The data should be loaded when the connector is created
      this.connected = true;
      this.updateStatus('connected');
      return true;
    } catch (error) {
      this.updateStatus('error');
      return false;
    }
  }

  async disconnect(): Promise<void> {
    this.connected = false;
    this.data = [];
    this.updateStatus('disconnected');
  }

  /**
   * Parse CSV content and load into memory
   */
  parseCSV(content: string, delimiter: string = ','): void {
    const lines = content.trim().split('\n');
    if (lines.length === 0) return;

    // Parse header
    this.columns = this.parseLine(lines[0], delimiter);
    
    // Parse data rows
    this.data = [];
    for (let i = 1; i < lines.length; i++) {
      const values = this.parseLine(lines[i], delimiter);
      const row: CSVRow = {};
      
      this.columns.forEach((col, index) => {
        let value: string | number | boolean | null = values[index] || '';
        
        // Try to convert to number
        const num = parseFloat(value);
        if (!isNaN(num) && String(num) === value.trim()) {
          value = num;
        }
        
        // Try to convert to boolean
        if (value.toLowerCase() === 'true') value = true;
        if (value.toLowerCase() === 'false') value = false;
        
        // Handle empty strings
        if (value === '') value = null;
        
        row[col] = value;
      });
      
      this.data.push(row);
    }
    
    // Update config
    this.config.config.rowCount = this.data.length;
    this.config.config.columns = this.columns;
  }

  private parseLine(line: string, delimiter: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === delimiter && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    
    result.push(current.trim());
    return result;
  }

  /**
   * Query the CSV data using a simple filter syntax
   * Format: "SELECT * FROM data WHERE column = value"
   * Or simple filter: "column:value" or "column>value"
   */
  async query(filter: string): Promise<QueryResult> {
    const startTime = Date.now();
    
    try {
      if (!this.connected || this.data.length === 0) {
        return {
          success: false,
          error: 'No data loaded',
          executionTimeMs: Date.now() - startTime,
          source: this.config.id,
        };
      }

      let results = [...this.data];

      // Parse simple filter syntax
      if (filter && filter !== '*' && filter !== 'ALL') {
        // Handle WHERE clause
        const whereMatch = filter.match(/WHERE\s+(\w+)\s*(=|!=|<>|<=?|>=?|LIKE|IN)\s*['"]?([^'"]+)['"]?/i);
        
        if (whereMatch) {
          const [, column, operator, value] = whereMatch;
          results = this.applyFilter(results, column, operator, value);
        }
        // Handle simple column:value syntax
        else if (filter.includes(':')) {
          const [column, value] = filter.split(':');
          results = this.applyFilter(results, column.trim(), '=', value.trim());
        }
        // Handle column>value or column<value
        else if (/(\w+)(<=|>=|<>|<|>)(\S+)/.test(filter)) {
          const match = filter.match(/(\w+)(<=|>=|<>|<|>)(\S+)/);
          if (match) {
            const [, column, operator, value] = match;
            results = this.applyFilter(results, column, operator, value);
          }
        }
      }

      return {
        success: true,
        data: results,
        rowsAffected: results.length,
        executionTimeMs: Date.now() - startTime,
        source: this.config.id,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Query failed',
        executionTimeMs: Date.now() - startTime,
        source: this.config.id,
      };
    }
  }

  private applyFilter(
    data: CSVRow[], 
    column: string, 
    operator: string, 
    value: string
  ): CSVRow[] {
    return data.filter(row => {
      const rowValue = row[column];
      const compareValue = isNaN(Number(value)) ? value : Number(value);
      
      switch (operator.toUpperCase()) {
        case '=':
          return rowValue == compareValue;
        case '!=':
        case '<>':
          return rowValue != compareValue;
        case '<':
          return rowValue !== null && rowValue !== undefined && 
                 (rowValue as number) < Number(compareValue);
        case '>':
          return rowValue !== null && rowValue !== undefined && 
                 (rowValue as number) > Number(compareValue);
        case '<=':
          return rowValue !== null && rowValue !== undefined && 
                 (rowValue as number) <= Number(compareValue);
        case '>=':
          return rowValue !== null && rowValue !== undefined && 
                 (rowValue as number) >= Number(compareValue);
        case 'LIKE':
          return String(rowValue).toLowerCase().includes(value.toLowerCase().replace(/%/g, ''));
        case 'IN':
          const inValues = value.replace(/[()]/g, '').split(',').map(v => v.trim());
          return inValues.some(v => v == rowValue);
        default:
          return rowValue == compareValue;
      }
    });
  }

  async getSchema(): Promise<DataSourceSchema> {
    return {
      sourceId: this.config.id,
      fields: this.columns.map(col => ({
        name: col,
        type: 'string', // Would need sampling to determine actual types
        description: `Column from ${this.config.config.filename}`,
      })),
    };
  }

  getRowCount(): number {
    return this.data.length;
  }

  getColumns(): string[] {
    return [...this.columns];
  }

  getData(): CSVRow[] {
    return [...this.data];
  }

  // Aggregate functions
  async aggregate(
    column: string, 
    operation: 'sum' | 'avg' | 'min' | 'max' | 'count' | 'count_distinct'
  ): Promise<QueryResult> {
    const startTime = Date.now();
    
    try {
      const values = this.data
        .map(row => row[column])
        .filter(v => v !== null && v !== undefined) as number[];
      
      let result: number;
      
      switch (operation) {
        case 'sum':
          result = values.reduce((a, b) => a + (Number(b) || 0), 0);
          break;
        case 'avg':
          result = values.reduce((a, b) => a + (Number(b) || 0), 0) / values.length;
          break;
        case 'min':
          result = Math.min(...values);
          break;
        case 'max':
          result = Math.max(...values);
          break;
        case 'count':
          result = this.data.length;
          break;
        case 'count_distinct':
          result = new Set(this.data.map(row => row[column])).size;
          break;
        default:
          throw new Error(`Unknown operation: ${operation}`);
      }
      
      return {
        success: true,
        data: { column, operation, result },
        executionTimeMs: Date.now() - startTime,
        source: this.config.id,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Aggregation failed',
        executionTimeMs: Date.now() - startTime,
        source: this.config.id,
      };
    }
  }
}
