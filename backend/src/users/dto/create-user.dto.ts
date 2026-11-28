import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Sexo } from '../../common/enums/tipo-problema.enum';
import { onlyDigits, toLowerTrim, trim } from '../../common/utils/transformers';
import { IsCpf } from '../../common/validators/is-cpf.validator';

export class CreateUserDto {
  @ApiProperty({ example: 'Maria da Silva', maxLength: 150 })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nome!: string;

  @ApiProperty({ example: 'maria@email.com' })
  @Transform(toLowerTrim)
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @ApiProperty({ example: 'senhaForte123', minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(72) // limite do bcrypt
  senha!: string;

  @ApiProperty({
    example: '52998224725',
    description: '11 dígitos (pontuação é ignorada)',
  })
  @Transform(onlyDigits)
  @IsCpf()
  cpf!: string;

  @ApiPropertyOptional({ enum: Sexo })
  @IsOptional()
  @IsEnum(Sexo)
  sexo?: Sexo;

  @ApiProperty({ example: 1995 })
  @IsInt()
  @Min(1900)
  @Max(new Date().getFullYear())
  anoNascimento!: number;

  @ApiProperty({
    example: '01310100',
    description: '8 dígitos (hífen é ignorado)',
  })
  @Transform(onlyDigits)
  @Matches(/^\d{8}$/, { message: 'cep deve ter 8 dígitos' })
  cep!: string;

  @ApiProperty({ example: '123', maxLength: 20 })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  numeroCasa!: string;

  @ApiPropertyOptional({ example: 'Apto 42', maxLength: 100 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  complemento?: string;
}
