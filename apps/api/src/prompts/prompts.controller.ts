import { 
  Controller, 
  Get, 
  Post, 
  Put, 
  Delete, 
  Body, 
  Param, 
  HttpCode, 
  HttpStatus, 
  Logger,
  Request,
  HttpException
} from '@nestjs/common';
import { OrchestrateService } from '../orchestrate/orchestrate.service';

@Controller('prompts')
export class PromptsController {
  private readonly logger = new Logger(PromptsController.name);

  constructor(private readonly orchestrateService: OrchestrateService) {}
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
