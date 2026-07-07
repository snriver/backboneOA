import { Module } from '@nestjs/common';
import { IntegrationController } from './integration.controller';
import { IntegrationService } from './integration.service';
import { SapClientService } from './sap-client.service';
import { SyncEngineService } from './sync-engine.service';

@Module({
  controllers: [IntegrationController],
  providers: [IntegrationService, SapClientService, SyncEngineService],
  exports: [SyncEngineService],
})
export class IntegrationModule {}
