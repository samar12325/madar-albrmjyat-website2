import { Body, ConflictException, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common'
import { ThrottlerGuard } from '@nestjs/throttler'
import { ContactDto } from './contact.dto.js'
import { ContactQueue } from './contact-queue.js'

@Controller('contact')
export class ContactController {
  constructor(private readonly queue: ContactQueue) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @UseGuards(ThrottlerGuard)
  receive(@Body() contact: ContactDto) {
    if (!this.queue.enqueue(contact)) throw new ConflictException('Contact request ID already in use')
    return { received: true }
  }
}
