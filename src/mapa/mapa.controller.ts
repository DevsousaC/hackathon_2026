import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  AreaQueryDto,
  BairrosQueryDto,
  ClustersQueryDto,
} from './dto/mapa-query.dto';
import {
  BairroDto,
  ClustersResponseDto,
  PontoDto,
} from './dto/mapa-response.dto';
import { MapaService } from './mapa.service';

@ApiTags('mapa')
@ApiBearerAuth()
@Controller('mapa')
@UseGuards(JwtAuthGuard)
export class MapaController {
  constructor(private readonly mapa: MapaService) {}

  @Get('pontos')
  @ApiOkResponse({
    type: PontoDto,
    isArray: true,
    description: 'Um pino por ocorrência aprovada dentro da área visível',
  })
  @ApiBadRequestResponse({ description: 'Área inválida ou grande demais' })
  pontos(@Query() q: AreaQueryDto): Promise<PontoDto[]> {
    return this.mapa.pontos(q);
  }

  @Get('clusters')
  @ApiOkResponse({
    type: ClustersResponseDto,
    description:
      'Agrupamento por raio (DBSCAN em metros) da área visível, modo misto ou por tipo',
  })
  @ApiBadRequestResponse({
    description: 'Área inválida, raio fora de 50–5000 m ou modo desconhecido',
  })
  clusters(@Query() q: ClustersQueryDto): Promise<ClustersResponseDto> {
    return this.mapa.clusters(q);
  }

  @Get('bairros')
  @ApiOkResponse({
    type: BairroDto,
    isArray: true,
    description: 'Contagem por bairro do endereço, com quebra por tipo',
  })
  bairros(@Query() q: BairrosQueryDto): Promise<BairroDto[]> {
    return this.mapa.bairros(q);
  }
}
