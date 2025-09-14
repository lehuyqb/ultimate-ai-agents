import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ApiClientService {
  private readonly logger = new Logger(ApiClientService.name);
  private readonly apiUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.apiUrl = this.configService.get('api.url') || 'http://localhost:3000';
    this.logger.log(`API Client initialized with URL: ${this.apiUrl}`);
  }

  async notifyRunCompleted(runId: string, finalOutput?: any, metadata?: any): Promise<void> {
    try {
      const url = `${this.apiUrl}/v1/orchestrate/runs/${runId}/completed`;
      this.logger.log(`Notifying API service about run completion: ${runId}`);
      this.logger.log(`Making request to: ${url}`);
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          runId,
          finalOutput,
          metadata,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(`API service responded with error: ${response.status} ${response.statusText}`);
        this.logger.error(`Response body: ${errorText}`);
        throw new Error(`Failed to notify API service: ${response.status} ${response.statusText} - ${errorText}`);
      }

      this.logger.log(`Successfully notified API service about run completion: ${runId}`);
    } catch (error) {
      this.logger.error(`Failed to notify API service about run completion ${runId}:`, error);
      // Don't throw error to avoid breaking the run completion process
    }
  }

  async notifyRunStatusUpdate(runId: string, status: string, message: string): Promise<void> {
    try {
      this.logger.log(`Notifying API service about run status update: ${runId} -> ${status}`);
      
      const response = await fetch(`${this.apiUrl}/v1/orchestrate/runs/${runId}/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          runId,
          status,
          message,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to notify API service: ${response.statusText}`);
      }

      this.logger.log(`Successfully notified API service about status update: ${runId} -> ${status}`);
    } catch (error) {
      this.logger.error(`Failed to notify API service about status update ${runId}:`, error);
      // Don't throw error to avoid breaking the run completion process
    }
  }
}
