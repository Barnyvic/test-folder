import { IsNotEmpty, IsString, IsUrl, IsUUID } from 'class-validator';

export class CreateVideoDto {
  @IsNotEmpty()
  @IsString()
  title: string;

  @IsNotEmpty()
  @IsString()
  description: string;

  @IsNotEmpty()
  @IsUrl()
  videoUrl: string;

  @IsNotEmpty()
  @IsUUID()
  userId: string;
}
