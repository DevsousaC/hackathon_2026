import { ApiProperty } from '@nestjs/swagger';
import {
  StatusProblema,
  TipoProblema,
} from '../../common/enums/tipo-problema.enum';

export class ProblemResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: TipoProblema })
  tipoProblema!: TipoProblema;

  @ApiProperty({ enum: StatusProblema, example: StatusProblema.APROVADO })
  status!: StatusProblema;

  @ApiProperty()
  latitude!: number;

  @ApiProperty()
  longitude!: number;

  @ApiProperty()
  cep!: string;

  @ApiProperty({ description: 'Legenda gerada pela VLM' })
  descricaoVlm!: string;

  @ApiProperty({ description: 'URL assinada, com validade curta' })
  imagemUrl!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;
}

export class ProblemRejectedDto {
  @ApiProperty({ example: 422 })
  statusCode!: number;

  @ApiProperty({
    enum: [StatusProblema.REJEITADO],
    example: StatusProblema.REJEITADO,
  })
  status!: StatusProblema.REJEITADO;

  @ApiProperty({
    example: 'A imagem não parece mostrar um problema urbano reconhecido',
  })
  message!: string;

  @ApiProperty({ description: 'Legenda gerada pela VLM' })
  descricaoVlm!: string;
}
