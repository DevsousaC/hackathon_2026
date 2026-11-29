import { ApiProperty } from '@nestjs/swagger';

export class TipoOcorrenciaDto {
  @ApiProperty({ example: 2 })
  id!: number;

  @ApiProperty({ example: 'Buraco na via', nullable: true, type: String })
  descricao!: string | null;

  @ApiProperty({ example: 3 })
  idDepartamento!: number;

  @ApiProperty({ example: 'Obras e Pavimentação' })
  departamento!: string;
}
