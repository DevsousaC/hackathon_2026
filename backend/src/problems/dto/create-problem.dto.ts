import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { onlyDigits, trim } from '../../common/utils/transformers';

/** Campos de texto do multipart (a imagem vem à parte, no campo `imagem`). */
export class CreateProblemDto {
  @ApiProperty({ example: -23.6036, minimum: -90, maximum: 90 })
  @Type(() => Number)
  @IsLatitude()
  latitude!: number;

  @ApiProperty({ example: -46.9196, minimum: -180, maximum: 180 })
  @Type(() => Number)
  @IsLongitude()
  longitude!: number;

  @ApiProperty({
    example: '06700000',
    description: '8 dígitos (hífen é ignorado)',
  })
  @Transform(onlyDigits)
  @Matches(/^\d{8}$/, { message: 'cep deve ter 8 dígitos' })
  cep!: string;

  @ApiProperty({
    example: 2,
    description: 'id de GET /tipos-ocorrencia escolhido pelo usuário',
  })
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  idTipoOcorr!: number;

  @ApiPropertyOptional({
    example: 'Buraco grande na faixa da direita',
    maxLength: 100,
    description: 'Texto livre do usuário',
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  descricao?: string;
}

/** Schema do multipart completo, só para o Swagger. */
export class CreateProblemMultipartDto extends CreateProblemDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'JPEG ou PNG, até 10 MB',
  })
  imagem!: unknown;
}
