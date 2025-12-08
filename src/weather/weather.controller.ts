import { Controller, Post, Body, Get, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { WeatherService } from './weather.service';
import { WeatherExportService } from './weather.export.service';
import { FilterWeatherDto } from './dto/filter-weather.dto';

@Controller('weather')
export class WeatherController {
  constructor(
    private weatherService: WeatherService,
    private exportService: WeatherExportService,
  ) { }

  @Get()
  async getFilteredLogs(@Query() filterDto: FilterWeatherDto) {
    return this.weatherService.findAll(filterDto);
  }

  @Post('logs')
  async createLog(@Body() payload: any) {
    return this.weatherService.create(payload);
  }
  @Post('seed/random')
  async seedRandom() {
    return this.weatherService.fetchRandomCityAndStore();
  }

  @Get('fortaleza/fetch')
  async fetchFortaleza() {
    return this.weatherService.fetchFortalezaCurrentAndStore();
  }

  @Get('logs')
  async getLogs(@Query() query: any) {
    return this.weatherService.findAll(query);
  }

  @Get('insights')
  async getInsights(@Query() query: any) {
    return this.weatherService.getInsights(query);
  }

  @Get('export.csv')//export csv
  async exportCsv(@Res() res: Response, @Query() query: any) {
    const rows = await this.weatherService.findForExport(query);
    const csv = this.exportService.generateCSV(rows);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=weather.csv');

    return res.send(csv);
  }

  @Get('export.xlsx')//export xlsx
  async exportXlsx(@Res() res: Response, @Query() query: any) {
    const rows = await this.weatherService.findForExport(query);
    const buffer = await this.exportService.generateXLSX(rows);


    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )

    res.setHeader(
      'Content-Disposition',
      'attachment; filename=weather.xlsx',
    );

    return res.end(buffer);
  }
}
