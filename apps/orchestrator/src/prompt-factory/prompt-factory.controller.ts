import { Controller, Get, Post, Put, Delete, Body, Param, HttpCode, HttpStatus, Logger } from '@nestjs/common';
import { PromptFactoryService } from './prompt-factory.service';

@Controller('prompts')
export class PromptFactoryController {
  private readonly logger = new Logger(PromptFactoryController.name);

  constructor(private readonly promptFactoryService: PromptFactoryService) {}

  @Get('templates')
  async getPromptTemplates(): Promise<any[]> {
    this.logger.log('Getting all prompt templates');
    
    try {
      const templates = await this.promptFactoryService.getAllPromptTemplates();
      this.logger.log(`Retrieved ${templates.length} prompt templates`);
      return templates;
    } catch (error) {
      this.logger.error('Failed to get prompt templates:', error);
      throw error;
    }
  }

  @Get('templates/:id')
  async getPromptTemplate(@Param('id') id: string): Promise<any> {
    this.logger.log(`Getting prompt template: ${id}`);
    
    try {
      const template = await this.promptFactoryService.getPromptTemplate(id);
      this.logger.log(`Retrieved prompt template ${id}`);
      return template;
    } catch (error) {
      this.logger.error(`Failed to get prompt template ${id}:`, error);
      throw error;
    }
  }

  @Get('archetypes')
  async getPromptArchetypes(): Promise<any[]> {
    this.logger.log('Getting all prompt archetypes');
    
    try {
      const archetypes = await this.promptFactoryService.getPromptArchetypes();
      this.logger.log(`Retrieved ${archetypes.length} prompt archetypes`);
      return archetypes;
    } catch (error) {
      this.logger.error('Failed to get prompt archetypes:', error);
      throw error;
    }
  }

  @Post('templates')
  @HttpCode(HttpStatus.CREATED)
  async createPromptTemplate(@Body() template: any): Promise<any> {
    this.logger.log('Creating new prompt template');
    
    try {
      const newTemplate = await this.promptFactoryService.createPromptTemplate(template);
      this.logger.log(`Created prompt template: ${newTemplate.id}`);
      return newTemplate;
    } catch (error) {
      this.logger.error('Failed to create prompt template:', error);
      throw error;
    }
  }

  @Put('templates/:id')
  async updatePromptTemplate(@Param('id') id: string, @Body() template: any): Promise<any> {
    this.logger.log(`Updating prompt template: ${id}`);
    
    try {
      const updatedTemplate = await this.promptFactoryService.updatePromptTemplate(id, template);
      this.logger.log(`Updated prompt template: ${id}`);
      return updatedTemplate;
    } catch (error) {
      this.logger.error(`Failed to update prompt template ${id}:`, error);
      throw error;
    }
  }

  @Delete('templates/:id')
  async deletePromptTemplate(@Param('id') id: string): Promise<{ message: string }> {
    this.logger.log(`Deleting prompt template: ${id}`);
    
    try {
      await this.promptFactoryService.deletePromptTemplate(id);
      this.logger.log(`Deleted prompt template: ${id}`);
      return { message: `Prompt template ${id} deleted successfully` };
    } catch (error) {
      this.logger.error(`Failed to delete prompt template ${id}:`, error);
      throw error;
    }
  }
}
