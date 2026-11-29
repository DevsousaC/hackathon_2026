import { Module } from '@nestjs/common';
import { StorageModule } from '../storage/storage.module';
import { MapaController } from './mapa.controller';
import { MapaRepository } from './mapa.repository';
import { MapaService } from './mapa.service';

@Module({
  imports: [StorageModule],
  controllers: [MapaController],
  providers: [MapaService, MapaRepository],
})
export class MapaModule {}
