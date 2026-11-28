import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CepModule } from '../cep/cep.module';
import { StorageModule } from '../storage/storage.module';
import { VisionModule } from '../vision/vision.module';
import { ProblemsController } from './problems.controller';
import { ProblemsRepository } from './problems.repository';
import { ProblemsService } from './problems.service';

@Module({
  imports: [AuthModule, CepModule, StorageModule, VisionModule],
  controllers: [ProblemsController],
  providers: [ProblemsService, ProblemsRepository],
})
export class ProblemsModule {}
