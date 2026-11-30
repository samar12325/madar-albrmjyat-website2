import { Transform, type TransformFnParams } from 'class-transformer'
import { Equals, IsEmail, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator'

function trimText({ value }: TransformFnParams) {
  return typeof value === 'string' ? value.trim() : value
}

class SenderDto {
  @IsOptional()
  @IsUUID('4')
  requestId?: string

  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string

  @Transform(trimText)
  @IsEmail()
  @MaxLength(254)
  email!: string
}

export class ContactDto extends SenderDto {
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  message!: string
}

export class QuoteDto extends SenderDto {
  @Transform(trimText)
  @IsString()
  @IsNotEmpty()
  @MaxLength(32_000)
  message!: string

  @Equals('on')
  privacy!: string

  @IsOptional()
  @IsString()
  @MaxLength(255)
  attachmentName?: string
}
