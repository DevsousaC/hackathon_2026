import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { LocalidadesModule } from '../localidades/localidades.module';
import { StorageModule } from '../storage/storage.module';
import { TiposOcorrenciaModule } from '../tipos-ocorrencia/tipos-ocorrencia.module';
import { VisionModule } from '../vision/vision.module';
import { ProblemsController } from './problems.controller';
import { ProblemsRepository } from './problems.repository';
import { ProblemsService } from './problems.service';

@Module({
  imports: [
    AuthModule,
    LocalidadesModule,
    StorageModule,
    TiposOcorrenciaModule,
    VisionModule,
  ],
  controllers: [ProblemsController],
  providers: [ProblemsService, ProblemsRepository],
})
export class ProblemsModule {}
