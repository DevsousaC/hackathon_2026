import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsPositive,
  Max,
  Min,
} from 'class-validator';

/** Retângulo visível do mapa. */
export class AreaQueryDto {
  @ApiProperty({ example: -23.62 })
  @Type(() => Number)
  @IsLatitude()
  minLat!: number;

  @ApiProperty({ example: -46.94 })
  @Type(() => Number)
  @IsLongitude()
  minLng!: number;

  @ApiProperty({ example: -23.59 })
  @Type(() => Number)
  @IsLatitude()
  maxLat!: number;

  @ApiProperty({ example: -46.9 })
  @Type(() => Number)
  @IsLongitude()
  maxLng!: number;

  @ApiPropertyOptional({ example: 2, description: 'Filtra um tipo' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  idTipoOcorr?: number;
}

/** Área opcional: sem os quatro limites, conta tudo. */
export class BairrosQueryDto {
  @ApiPropertyOptional({ example: -23.62 })
  @IsOptional()
  @Type(() => Number)
  @IsLatitude()
  minLat?: number;

  @ApiPropertyOptional({ example: -46.94 })
  @IsOptional()
  @Type(() => Number)
  @IsLongitude()
  minLng?: number;

  @ApiPropertyOptional({ example: -23.59 })
  @IsOptional()
  @Type(() => Number)
  @IsLatitude()
  maxLat?: number;

  @ApiPropertyOptional({ example: -46.9 })
  @IsOptional()
  @Type(() => Number)
  @IsLongitude()
  maxLng?: number;

  @ApiPropertyOptional({ example: 2, description: 'Filtra um tipo' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  idTipoOcorr?: number;
}

export const MODOS = ['misto', 'tipo'] as const;
export type ModoCluster = (typeof MODOS)[number];

export class ClustersQueryDto extends AreaQueryDto {
  @ApiPropertyOptional({
    example: 300,
    default: 300,
    minimum: 50,
    maximum: 5000,
    description: 'Raio em metros que cada ponto estende para achar vizinhos',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(50)
  @Max(5000)
  raio: number = 300;

  @ApiPropertyOptional({
    example: 3,
    default: 3,
    minimum: 2,
    maximum: 50,
    description: 'Mínimo de ocorrências para formar um grupo',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2)
  @Max(50)
  minimo: number = 3;

  @ApiPropertyOptional({
    enum: MODOS,
    default: 'misto',
    description:
      'misto: todos os tipos juntos (locais com vários problemas). tipo: só o mesmo tipo se agrupa, ordenado por pessoas diferentes (prioridade)',
  })
  @IsOptional()
  @IsIn(MODOS)
  modo: ModoCluster = 'misto';
}
