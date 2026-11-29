import { ApiProperty } from '@nestjs/swagger';
import { StatusImagem, StatusOrdem } from '../../common/enums/status.enum';
import { OrdemServicoDto } from './problem-response.dto';

export class EnderecoDto {
  @ApiProperty({ example: '06700000' })
  cep!: string;

  @ApiProperty({ nullable: true, type: String })
  logradouro!: string | null;

  @ApiProperty({ nullable: true, type: String })
  bairro!: string | null;

  @ApiProperty({ nullable: true, type: String })
  cidade!: string | null;

  @ApiProperty({ nullable: true, type: String })
  uf!: string | null;
}

export class ProblemDetailDto {
  @ApiProperty({ example: 11 })
  id!: number;

  @ApiProperty({ example: 7 })
  idUsuario!: number;

  @ApiProperty({ example: 2 })
  idTipoOcorr!: number;

  @ApiProperty({ nullable: true, type: String, example: 'Buraco na via' })
  tipo!: string | null;

  @ApiProperty({ example: 'Obras e Pavimentação' })
  departamento!: string;

  @ApiProperty({ example: -23.6036 })
  latitude!: number;

  @ApiProperty({ example: -46.9196 })
  longitude!: number;

  @ApiProperty({ type: EnderecoDto })
  endereco!: EnderecoDto;

  @ApiProperty({ nullable: true, type: String })
  descricao!: string | null;

  @ApiProperty({ nullable: true, type: String })
  descricaoVlm!: string | null;

  @ApiProperty({ enum: StatusImagem })
  statusImagem!: StatusImagem;

  @ApiProperty({ type: OrdemServicoDto, nullable: true })
  ordemServico!: { id: number; status: StatusOrdem } | null;

  @ApiProperty({ nullable: true, type: String, description: 'URL assinada' })
  imagemUrl!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;
}
