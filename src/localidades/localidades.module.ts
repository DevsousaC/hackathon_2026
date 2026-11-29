import { Module } from '@nestjs/common';
import { LocalidadesRepository } from './localidades.repository';

@Module({
  providers: [LocalidadesRepository],
  exports: [LocalidadesRepository],
})
export class LocalidadesModule {}
