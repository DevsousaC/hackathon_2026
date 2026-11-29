import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { validateEnv } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { HealthController } from './health.controller';
import { MapaModule } from './mapa/mapa.module';
import { ProblemsModule } from './problems/problems.module';
import { TiposOcorrenciaModule } from './tipos-ocorrencia/tipos-ocorrencia.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validateEnv,
    }),
    DatabaseModule,
    UsersModule,
    AuthModule,
    TiposOcorrenciaModule,
    ProblemsModule,
    MapaModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
