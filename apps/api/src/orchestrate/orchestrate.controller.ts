import {
  Controller,
  Request,
  Post,
  Get,
  Delete,
  Put,
  Body,
  Param,
  HttpStatus,
  HttpException,
  Logger
} from '@nestjs/common';
import { OrchestrateService } from './orchestrate.service';

@Controller('orchestrate')
export class OrchestrateController {
  private readonly logger = new Logger(OrchestrateController.name);

  constructor(private readonly orchestrateService: OrchestrateService) { }

  @Get('health')
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
    };
  }

  @Post('runs/:runId/completed')
  async handleRunCompleted(
    @Param('runId') runId: string,
    @Body() body: { finalOutput?: any; metadata?: any }
  ): Promise<{ success: boolean }> {
    this.logger.log(`Received run completion notification for ${runId}`);
    
    try {
      await this.orchestrateService.handleRunCompleted(runId, body.finalOutput, body.metadata);
      return { success: true };
    } catch (error) {
      this.logger.error(`Failed to handle run completion for ${runId}:`, error);
      throw new HttpException(
        { error: 'Failed to handle run completion' },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post('runs/:runId/status')
  async handleRunStatusUpdate(
    @Param('runId') runId: string,
    @Body() body: { status: string; message: string }
  ): Promise<{ success: boolean }> {
    this.logger.log(`Received run status update for ${runId}: ${body.status}`);
    
    try {
      await this.orchestrateService.handleRunStatusUpdate(runId, body.status, body.message);
      return { success: true };
    } catch (error) {
      this.logger.error(`Failed to handle run status update for ${runId}:`, error);
      throw new HttpException(
        { error: 'Failed to handle run status update' },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post()
  async handlePostRootRequest(@Body() body: any, @Request() request: Request): Promise<any> {
    return this.handleRequest(body, request);
  }
  @Post('*')
  async handlePostRequest(@Body() body: any, @Request() request: Request): Promise<any> {
    return this.handleRequest(body, request);
  }
  @Put('*')
  async handlePutRequest(@Body() body: any, @Request() request: Request): Promise<any> {
    return this.handleRequest(body, request);
  }
  @Get('*')
  async handleGetRequest(@Body() body: any, @Request() request: Request): Promise<any> {
    return this.handleRequest(body, request);
  }
  @Delete('*')
  async handleDeleteRequest(@Body() body: any, @Request() request: Request): Promise<any> {
    return this.handleRequest(body, request);
  }


  async handleRequest(@Body() body: any, @Request() request: Request): Promise<any> {
    try {

      // Extract path from params (remove /v1 prefix)
      const path = request.url.split('/').slice(1).join('/');
      
      // Get HTTP method from request
      const method = request.method.toUpperCase();

      if (method === 'GET') {
        const response = await this.orchestrateService.callOrchestrator(path, method);

        this.logger.log(`Request handled successfully`);
        return response;
      } else {
        // Forward request to orchestrator service
        const response = await this.orchestrateService.callOrchestrator(path, method, body);

        this.logger.log(`Request handled successfully`);
        return response;
      }

    } catch (error) {
      this.logger.error('Request failed:', error);

      if (error instanceof HttpException) {
        throw error;
      }

      throw new HttpException(
        {
          error: 'Internal server error',
          message: error instanceof Error ? error.message : 'Unknown error'
        },
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}
