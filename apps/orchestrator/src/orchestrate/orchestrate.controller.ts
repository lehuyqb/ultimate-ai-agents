import { Controller, Post, Get, Body, Param, HttpCode, HttpStatus, Logger, Delete } from '@nestjs/common';
import { OrchestrateService } from './orchestrate.service';
import { OrchestrateRequest, OrchestrateResponse, OrchestrateRequestSchema } from './orchestrate.dto';

@Controller('orchestrate')
export class OrchestrateController {
  private readonly logger = new Logger(OrchestrateController.name);

  constructor(private readonly orchestrateService: OrchestrateService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async createRun(@Body() request: OrchestrateRequest): Promise<OrchestrateResponse> {
    this.logger.log(`Received orchestrate request for goal: ${request.goal}`);
    
    // Validate request
    const validatedRequest = OrchestrateRequestSchema.parse(request);
    
    // Create run
    const response = await this.orchestrateService.createRun(validatedRequest);
    
    this.logger.log(`Created run ${response.runId} with status: ${response.status}`);
    
    return response;
  }

  @Get('runs/:runId/status')
  async getRunStatus(@Param('runId') runId: string): Promise<OrchestrateResponse> {
    this.logger.log(`Getting status for run: ${runId}`);
    
    const response = await this.orchestrateService.getRunStatus(runId);
    
    this.logger.log(`Retrieved status for run ${runId}: ${response.status}`);
    
    return response;
  }

  @Get('runs/:runId/results')
  async getRunResults(@Param('runId') runId: string): Promise<any> {
    this.logger.log(`Getting results for run: ${runId}`);
    
    const response = await this.orchestrateService.getRunResult(runId);
    
    this.logger.log(`Retrieved results for run ${runId} with ${response.metadata.taskCount} tasks`);
    
    return response;
  }

  @Get('runs/:runId/result')
  async getRunResult(@Param('runId') runId: string): Promise<any> {
    this.logger.log(`Getting result for run: ${runId}`);
    
    const response = await this.orchestrateService.getRunResult(runId);
    
    this.logger.log(`Retrieved result for run ${runId} with ${response.metadata.taskCount} tasks`);
    
    return response;
  }

  @Get('runs/:runId/tasks')
  async getRunTasks(@Param('runId') runId: string): Promise<any> {
    this.logger.log(`Getting tasks for run: ${runId}`);
    
    const run = await this.orchestrateService.getRunStatus(runId);
    const tasks = await this.orchestrateService.getRunTasks(runId);
    
    this.logger.log(`Retrieved ${tasks.length} tasks for run ${runId}`);
    
    return {
      runId,
      status: run.status,
      tasks,
    };
  }

  @Get('runs')
  async getAllRuns(): Promise<any> {
    this.logger.log('Getting all runs');
    
    const runs = await this.orchestrateService.getAllRuns();
    
    this.logger.log(`Retrieved ${runs.length} runs`);
    
    return {
      runs,
      count: runs.length,
    };
  }

  @Delete('runs/:runId')
  async deleteRun(@Param('runId') runId: string): Promise<{ status: string; message?: string }> {
    this.logger.log(`Deleting run: ${runId}`);
    try {
      await this.orchestrateService.deleteRun(runId);
      this.logger.log(`Deleted run ${runId} with status: success`);
      return { status: 'success', message: `Run deleted successfully ${runId}` };
    } catch (error) {
      this.logger.error(`Failed to delete run ${runId}:`, error);
      return { status: 'error', message: error instanceof Error ? error.message : `Failed to delete run ${runId}: ${error}` };
    }
  }

  @Post('planner/generate')
  @HttpCode(HttpStatus.OK)
  async generatePlan(@Body() request: { goal: string }): Promise<any> {
    this.logger.log(`Generating plan for goal: ${request.goal}`);
    
    try {
      const plan = await this.orchestrateService.generatePlan(request.goal);
      this.logger.log(`Generated plan with ${plan.plan.length} tasks`);
      return plan;
    } catch (error) {
      this.logger.error('Failed to generate plan:', error);
      throw new Error(`Failed to generate plan: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}
