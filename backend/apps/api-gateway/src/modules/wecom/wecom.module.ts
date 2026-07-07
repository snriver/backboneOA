import { Module } from '@nestjs/common';
import { WecomController } from './wecom.controller';
import { WecomService } from './wecom.service';
import { WecomClientService } from './wecom-client.service';

@Module({
  controllers: [WecomController],
  providers: [WecomService, WecomClientService],
  exports: [WecomService],
})
export class WecomModule {}
