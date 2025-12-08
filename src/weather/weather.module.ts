import { Module } from '@nestjs/common';
import { WeatherService } from './weather.service';
import { WeatherController } from './weather.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { WeatherLog, WeatherLogSchema } from './schemas/weather.schema';
import { WeatherExportService } from './weather.export.service';
import { HttpModule } from '@nestjs/axios';
@Module({
  imports: [
    MongooseModule.forFeature([{
      name: WeatherLog.name, schema: WeatherLogSchema
    },
    ]),
    HttpModule.register({
      timeout: 5000,
      maxRedirects: 5,
    }),
    WeatherModule,
  ],
  providers: [WeatherService, WeatherExportService],
  controllers: [WeatherController]
})
export class WeatherModule { }
