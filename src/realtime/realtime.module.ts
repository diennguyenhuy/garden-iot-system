import { Module } from '@nestjs/common';
import { RealtimeGateway } from './realtime.gateway.js';
import { AuthModule } from '../auth/auth.module.js';
import { UsersModule } from '../users/users.module.js';
import { GardensModule } from '../gardens/gardens.module.js';

@Module({
  providers: [RealtimeGateway],
  imports: [AuthModule, UsersModule, GardensModule],
})
export class RealtimeModule {}
