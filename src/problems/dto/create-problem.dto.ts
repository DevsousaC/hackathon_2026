import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsOptional,
  Matches,
} from 'class-validator';
import { TipoProblema } from '../../common/enums/tipo-problema.enum';
import { onlyDigits } from '../../common/utils/transformers';

/** Campos de texto do multipart (a imagem vem à parte, no campo `imagem`). */
export class CreateProblemDto {
  @ApiProperty({ example: -23.55052, minimum: -90, maximum: 90 })
  @Type(() => Number)
  @IsLatitude()
  latitude!: number;

  @ApiProperty({ example: -46.633308, minimum: -180, maximum: 180 })
  @Type(() => Number)
  @IsLongitude()
  longitude!: number;

  @ApiProperty({
    example: '01310100',
    description: '8 dígitos (hífen é ignorado)',
  })
  @Transform(onlyDigits)
  @Matches(/^\d{8}$/, { message: 'cep deve ter 8 dígitos' })
  cep!: string;

  @ApiPropertyOptional({
    enum: TipoProblema,
    description:
      'Se omitido, é inferido pelas palavras-chave que casaram com a descrição da imagem',
  })
  @IsOptional()
  @IsEnum(TipoProblema)
  tipoProblema?: TipoProblema;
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
