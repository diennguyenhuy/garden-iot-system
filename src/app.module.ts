import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { validateEnv } from './common/config/env.validation.js';
import { DatabaseModule } from './infrastructure/database/database.module.js';
import { UsersModule } from './users/users.module.js';
import { AuthModule } from './auth/auth.module.js';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { GardensModule } from './gardens/gardens.module.js';
import { VegetablesModule } from './vegetables/vegetables.module.js';
import { SalesModule } from './sales/sales.module.js';
import { RevenueModule } from './revenue/revenue.module.js';
import { DevicesModule } from './devices/devices.module.js';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { SensorDataModule } from './sensor-data/sensor-data.module.js';
import { MqttModule } from './mqtt/mqtt.module.js';
import { RealtimeModule } from './realtime/realtime.module.js';
import { EnvironmentControlModule } from './environment-control/environment-control.module.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { HttpLoggerMiddleware } from './common/middleware/http-logger.middleware.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'garden',
    }),
    DatabaseModule,
    UsersModule,
    AuthModule,
    GardensModule,
    VegetablesModule,
    SalesModule,
    RevenueModule,
    DevicesModule,
    EventEmitterModule.forRoot(),
    SensorDataModule,
    MqttModule,
    RealtimeModule,
    EnvironmentControlModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(HttpLoggerMiddleware).forRoutes('*path');
  }
}
