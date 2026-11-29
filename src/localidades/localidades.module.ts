import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { LocalidadesRepository } from './localidades.repository';
import { LocalidadesService } from './localidades.service';

@Module({
  imports: [HttpModule],
  providers: [LocalidadesRepository, LocalidadesService],
  exports: [LocalidadesRepository, LocalidadesService],
})
export class LocalidadesModule {}
