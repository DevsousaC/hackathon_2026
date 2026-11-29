import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { StatusOrdem } from '../../common/enums/status.enum';
import { trim } from '../../common/utils/transformers';

export class UpdateStatusDto {
  @ApiProperty({ enum: StatusOrdem, example: StatusOrdem.EM_ANDAMENTO })
  @IsEnum(StatusOrdem)
  status!: StatusOrdem;

  @ApiPropertyOptional({ example: 'Equipe a caminho', maxLength: 500 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  observacao?: string;
}

export class HistoricoDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 11 })
  idOrdemServico!: number;

  @ApiProperty({ enum: StatusOrdem, nullable: true })
  statusAnterior!: StatusOrdem | null;

  @ApiProperty({ enum: StatusOrdem })
  statusNovo!: StatusOrdem;

  @ApiProperty({
    nullable: true,
    type: Number,
    description: 'id_usuario de quem mudou',
  })
  alteradoPor!: number | null;

  @ApiProperty({ nullable: true, type: String })
  observacao!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  dataHora!: Date;
}
