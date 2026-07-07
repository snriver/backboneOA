import { Module } from '@nestjs/common';
import { WorkflowController } from './workflow.controller';
import { WorkflowService } from './workflow.service';
import { WorkflowEngine } from './workflow.engine';
import { FormTemplateController } from './form-template.controller';
import { FormTemplateService } from './form-template.service';

@Module({
  controllers: [WorkflowController, FormTemplateController],
  providers: [WorkflowService, WorkflowEngine, FormTemplateService],
  exports: [WorkflowService, WorkflowEngine],
})
export class WorkflowModule {}
