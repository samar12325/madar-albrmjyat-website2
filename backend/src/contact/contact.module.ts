import { Module } from '@nestjs/common'
import { ThrottlerModule } from '@nestjs/throttler'
import { ContactController } from './contact.controller.js'
import { ContactQueue } from './contact-queue.js'
import { ContactService } from './contact.service.js'
import { QuoteController } from './quote.controller.js'

@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 5 }])],
  controllers: [ContactController, QuoteController],
  providers: [ContactQueue, ContactService],
})
export class ContactModule {}
