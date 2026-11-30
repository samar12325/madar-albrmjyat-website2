import { Body, ConflictException, Controller, HttpCode, HttpStatus, PayloadTooLargeException, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { ThrottlerGuard } from '@nestjs/throttler'
import { ContactQueue } from './contact-queue.js'
import { QuoteDto } from './contact.dto.js'

const maxAttachmentSize = 10_000_000

interface UploadedQuoteFile {
  mimetype: string
  buffer: Buffer
}

@Controller('quotes')
export class QuoteController {
  constructor(private readonly queue: ContactQueue) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @UseGuards(ThrottlerGuard)
  @UseInterceptors(FileInterceptor('attachment', {
    limits: { files: 1, fields: 6, fieldSize: 128_000, fileSize: maxAttachmentSize + 1 },
  }))
  receive(@Body() quote: QuoteDto, @UploadedFile() file?: UploadedQuoteFile) {
    if (file && file.buffer.length > maxAttachmentSize) throw new PayloadTooLargeException()

    const attachment = file ? {
      name: quote.attachmentName?.trim().replace(/[\\/\x00-\x1f\x7f]/g, '_') || 'requirements',
      type: file.mimetype || 'application/octet-stream',
      data: file.buffer,
    } : undefined

    if (!this.queue.enqueue(quote, { attachment })) throw new ConflictException('Quote request ID already in use')
    return { received: true }
  }
}
