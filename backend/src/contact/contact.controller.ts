import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common'
import { ThrottlerGuard } from '@nestjs/throttler'
import { ContactDto } from './contact.dto.js'
import { ContactService } from './contact.service.js'

@Controller('contact')
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @UseGuards(ThrottlerGuard)
  async receive(@Body() contact: ContactDto) {
    await this.contactService.deliver(contact)
    return { received: true }
  }
}
