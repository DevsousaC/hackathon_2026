import { ApiProperty } from '@nestjs/swagger';
import { StatusImagem, StatusOrdem } from '../../common/enums/status.enum';

export class OrdemServicoDto {
  @ApiProperty({ example: 11 })
  id!: number;

  @ApiProperty({ enum: StatusOrdem, example: StatusOrdem.ABERTA })
  status!: StatusOrdem;
}

class ProblemBaseDto {
  @ApiProperty({ example: 11, description: 'id_ocorrencia' })
  id!: number;

  @ApiProperty({ example: 2 })
  idTipoOcorr!: number;

  @ApiProperty({
    example: 2,
    nullable: true,
    type: Number,
    description: 'Tipo que as palavras-chave da legenda indicam (dica)',
  })
  idTipoSugerido!: number | null;

  @ApiProperty({ example: -23.6036 })
  latitude!: number;

  @ApiProperty({ example: -46.9196 })
  longitude!: number;

  @ApiProperty({ example: '06700000' })
  cep!: string;

  @ApiProperty({ nullable: true, type: String })
  descricao!: string | null;

  @ApiProperty({ description: 'Legenda gerada pela VLM' })
  descricaoVlm!: string;
}

export class ProblemResponseDto extends ProblemBaseDto {
  @ApiProperty({
    enum: [StatusImagem.APROVADA],
    example: StatusImagem.APROVADA,
  })
  statusImagem!: StatusImagem;

  @ApiProperty({ type: OrdemServicoDto })
  ordemServico!: OrdemServicoDto;

  @ApiProperty({ description: 'URL assinada, com validade curta' })
  imagemUrl!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;
}

/** Corpo do 422: a ocorrência fica gravada como rejeitada, sem ordem de serviço. */
export class ProblemRejectedDto extends ProblemBaseDto {
  @ApiProperty({ example: 422 })
  statusCode!: number;

  @ApiProperty({
    enum: [StatusImagem.REJEITADA],
    example: StatusImagem.REJEITADA,
  })
  statusImagem!: StatusImagem;

  @ApiProperty({
    example: 'A imagem não parece mostrar um problema urbano reconhecido',
  })
  message!: string;
}
