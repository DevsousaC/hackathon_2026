import { ApiProperty } from '@nestjs/swagger';

export class UserResponseDto {
  @ApiProperty({ example: 11 })
  id!: number;

  @ApiProperty()
  nome!: string;
}
