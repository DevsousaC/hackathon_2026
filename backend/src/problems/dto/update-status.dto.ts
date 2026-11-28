import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { StatusProblema } from '../../common/enums/tipo-problema.enum';

export class UpdateStatusDto {
  @ApiProperty({
    enum: StatusProblema,
    example: StatusProblema.EM_ANALISE,
    description:
      'APROVADO → EM_ANALISE | REJEITADO; EM_ANALISE → EM_ANDAMENTO | REJEITADO; EM_ANDAMENTO → RESOLVIDO',
  })
  @IsEnum(StatusProblema)
  status!: StatusProblema;

  @ApiPropertyOptional({
    example: 'Equipe de pavimentação agendada para segunda',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observacao?: string;
}

export class StatusHistoryEntryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  problemaId!: string;

  @ApiProperty({
    enum: StatusProblema,
    nullable: true,
    description: 'Nulo no registro de criação da ocorrência',
  })
  statusAnterior!: StatusProblema | null;

  @ApiProperty({ enum: StatusProblema })
  statusNovo!: StatusProblema;

  @ApiProperty({ type: String, nullable: true })
  observacao!: string | null;

  @ApiProperty({ format: 'uuid', description: 'Usuário que fez a mudança' })
  alteradoPor!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;
}
