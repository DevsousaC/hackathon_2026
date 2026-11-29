import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { onlyDigits } from '../../common/utils/transformers';

export class LoginDto {
  @ApiProperty({
    example: '52998224725',
    description: '11 dígitos (pontuação é ignorada)',
  })
  @Transform(onlyDigits)
  @Matches(/^\d{11}$/, { message: 'cpf deve ter 11 dígitos' })
  cpf!: string;

  @ApiProperty({ example: 'senhaForte123' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(72)
  senha!: string;
}

export class LoginResponseDto {
  @ApiProperty()
  accessToken!: string;

  @ApiProperty({ example: 'Bearer' })
  tokenType!: 'Bearer';

  @ApiProperty({ example: 3600, description: 'Validade em segundos' })
  expiresIn!: number;
}
