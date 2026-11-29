import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { TipoOcorrenciaDto } from './dto/tipo-ocorrencia.dto';
import { TiposOcorrenciaRepository } from './tipos-ocorrencia.repository';

@ApiTags('tipos-ocorrencia')
@Controller('tipos-ocorrencia')
export class TiposOcorrenciaController {
  constructor(private readonly tipos: TiposOcorrenciaRepository) {}

  /** Lista para o app montar o seletor de tipo antes do envio. */
  @Get()
  @ApiOkResponse({ type: TipoOcorrenciaDto, isArray: true })
  findAll(): Promise<TipoOcorrenciaDto[]> {
    return this.tipos.findAll();
  }
}
