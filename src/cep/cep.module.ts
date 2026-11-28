import { Module } from '@nestjs/common';
import { CepRepository } from './cep.repository';

@Module({
  providers: [CepRepository],
  exports: [CepRepository],
})
export class CepModule {}
