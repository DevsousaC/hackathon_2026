import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { Papel } from '../../common/enums/status.enum';

export class UpdatePapelDto {
  @ApiProperty({ enum: Papel, example: Papel.GESTOR })
  @IsEnum(Papel)
  papel!: Papel;
}

export class UsuarioPapelDto {
  @ApiProperty({ example: 12 })
  id!: number;

  @ApiProperty({ nullable: true, type: String })
  nome!: string | null;

  @ApiProperty({ enum: Papel })
  papel!: Papel;
}
