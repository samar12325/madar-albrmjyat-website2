import { Module } from '@nestjs/common'
import { ThrottlerModule } from '@nestjs/throttler'
import { ContactController } from './contact.controller'
import { ContactQueue } from './contact-queue'
import { ContactService } from './contact.service'
import { QuoteController } from './quote.controller'

@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 5 }])],
  controllers: [ContactController, QuoteController],
  providers: [ContactQueue, ContactService],
})
export class ContactModule {}
