import { ApiProperty } from '@nestjs/swagger';
import { StatusOrdem } from '../../common/enums/status.enum';

export class PontoDto {
  @ApiProperty({ example: 11 })
  id!: number;

  @ApiProperty({ example: -23.6036 })
  latitude!: number;

  @ApiProperty({ example: -46.9196 })
  longitude!: number;

  @ApiProperty({ example: 2 })
  idTipoOcorr!: number;

  @ApiProperty({ nullable: true, type: String, example: 'Buraco na via' })
  tipo!: string | null;

  @ApiProperty({ enum: StatusOrdem, nullable: true })
  statusOrdem!: StatusOrdem | null;

  @ApiProperty({ nullable: true, type: String })
  bairro!: string | null;

  @ApiProperty({ nullable: true, type: String, description: 'URL assinada' })
  imagemUrl!: string | null;
}

export class ContagemTipoDto {
  @ApiProperty({ example: 2 })
  idTipoOcorr!: number;

  @ApiProperty({ nullable: true, type: String })
  tipo!: string | null;

  @ApiProperty({ example: 6 })
  quantidade!: number;

  @ApiProperty({ example: 5, description: 'Pessoas diferentes que relataram' })
  pessoas!: number;
}

export class CentroDto {
  @ApiProperty() latitude!: number;
  @ApiProperty() longitude!: number;
}

export class ClusterDto {
  @ApiProperty({ example: 1, description: '1 = mais urgente' })
  prioridade!: number;

  @ApiProperty({ nullable: true, type: Number, description: 'Só no modo tipo' })
  idTipoOcorr!: number | null;

  @ApiProperty({ nullable: true, type: String })
  tipo!: string | null;

  @ApiProperty({ type: CentroDto })
  centro!: CentroDto;

  @ApiProperty({
    description: 'Distância do centro ao ponto mais longe, em metros',
  })
  raioMetros!: number;

  @ApiProperty({ description: 'Total de relatos' })
  quantidade!: number;

  @ApiProperty({ description: 'Pessoas diferentes que relataram' })
  pessoas!: number;

  @ApiProperty({ type: ContagemTipoDto, isArray: true })
  porTipo!: ContagemTipoDto[];

  @ApiProperty({ type: Number, isArray: true })
  ocorrencias!: number[];
}

export class IsoladoDto {
  @ApiProperty() id!: number;
  @ApiProperty() latitude!: number;
  @ApiProperty() longitude!: number;
  @ApiProperty() idTipoOcorr!: number;
}

export class ClustersResponseDto {
  @ApiProperty({ enum: ['misto', 'tipo'] })
  modo!: string;

  @ApiProperty() raio!: number;
  @ApiProperty() minimo!: number;

  @ApiProperty({ type: ClusterDto, isArray: true })
  clusters!: ClusterDto[];

  @ApiProperty({
    type: IsoladoDto,
    isArray: true,
    description: 'Pontos sem vizinhos suficientes no raio',
  })
  isolados!: IsoladoDto[];
}

export class BairroDto {
  @ApiProperty({ nullable: true, type: String, example: 'Vila Nova' })
  bairro!: string | null;

  @ApiProperty({ nullable: true, type: String, example: 'Cotia' })
  cidade!: string | null;

  @ApiProperty({ nullable: true, type: String, example: 'SP' })
  uf!: string | null;

  @ApiProperty({ type: CentroDto, description: 'Média das coordenadas' })
  centro!: CentroDto;

  @ApiProperty() quantidade!: number;
  @ApiProperty() pessoas!: number;

  @ApiProperty({ type: ContagemTipoDto, isArray: true })
  porTipo!: ContagemTipoDto[];
}
