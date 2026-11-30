import 'reflect-metadata'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Logger, ValidationPipe } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module.js'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const config = app.get(ConfigService)

  const formLogs = new Logger('FormRequests')
  app.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const path = req.url?.split('?', 1)[0].replace(/\/$/, '')
    if (req.method !== 'POST' || !path || !/^\/(?:api\/)?(?:contact|quotes)$/.test(path)) return next()

    const start = performance.now()
    formLogs.log(JSON.stringify({ event: 'form_request_received', path }))
    res.once('finish', () => {
      formLogs.log(JSON.stringify({
        event: 'form_request_completed',
        path,
        status: res.statusCode,
        elapsedMs: Math.round(performance.now() - start),
      }))
    })
    next()
  })

  app.setGlobalPrefix('api')
  app.useGlobalPipes(new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    validationError: { target: false, value: false },
  }))

  const origins = config.get<string>('FRONTEND_ORIGIN', '').split(',').map((origin) => origin.trim()).filter(Boolean)
  if (origins.length) app.enableCors({ origin: origins, methods: ['POST'] })

  app.enableShutdownHooks()
  const port = Number(config.get<string>('PORT', '3001'))
  await app.listen(port, config.get<string>('HOST', '127.0.0.1'))
}

void bootstrap()
