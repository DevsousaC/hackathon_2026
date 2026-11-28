import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { toLowerTrim } from '../../common/utils/transformers';

export class LoginDto {
  @ApiProperty({ example: 'maria@email.com' })
  @Transform(toLowerTrim)
  @IsEmail()
  email!: string;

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
