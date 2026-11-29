import { Module } from '@nestjs/common';
import { TiposOcorrenciaController } from './tipos-ocorrencia.controller';
import { TiposOcorrenciaRepository } from './tipos-ocorrencia.repository';

@Module({
  controllers: [TiposOcorrenciaController],
  providers: [TiposOcorrenciaRepository],
  exports: [TiposOcorrenciaRepository],
})
export class TiposOcorrenciaModule {}
