import 'reflect-metadata'
import { ValidationPipe } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module.js'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const config = app.get(ConfigService)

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
