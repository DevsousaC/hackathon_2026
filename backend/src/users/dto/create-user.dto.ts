import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Sexo } from '../../common/enums/status.enum';
import { onlyDigits, trim } from '../../common/utils/transformers';
import { IsCpf } from '../../common/validators/is-cpf.validator';

/** Limites de tamanho seguem as colunas de `usuarios`. */
export class CreateUserDto {
  @ApiProperty({ example: 'Maria da Silva', maxLength: 100 })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nome!: string;

  @ApiProperty({
    example: '52998224725',
    description: '11 dígitos (pontuação é ignorada). Usado no login.',
  })
  @Transform(onlyDigits)
  @IsCpf()
  cpf!: string;

  @ApiProperty({ example: 'senhaForte123', minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(72) // limite do bcrypt
  senha!: string;

  @ApiPropertyOptional({ enum: Sexo, description: 'M, F ou O (outro)' })
  @IsOptional()
  @IsEnum(Sexo)
  sexo?: Sexo;

  @ApiProperty({
    example: '06700000',
    description: '8 dígitos (hífen é ignorado)',
  })
  @Transform(onlyDigits)
  @Matches(/^\d{8}$/, { message: 'cep deve ter 8 dígitos' })
  cep!: string;

  @ApiProperty({ example: '123', maxLength: 10 })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  numeroCasa!: string;

  @ApiPropertyOptional({ example: 'Apto 42', maxLength: 50 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(50)
  complemento?: string;
}
