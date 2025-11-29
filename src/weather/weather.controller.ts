import { Controller, Post, Body, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { WeatherService } from './weather.service';
import * as ExcelJS from 'exceljs';

@Controller('api/weather')
export class WeatherController {
    constructor(private weatherService: WeatherService) {}

    @Post('logs')//receive logs from worker
    async createLog(@Body() payload: any) {
        return this.weatherService.create(payload);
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
    async exportCsv(@Res() res: Response,
    @Query() query: any) {
        const rows = await this.weatherService.findForExport(query);

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=weather.csv');

        const header = "timestamp_utc, lat,lon,temperature_c,humidity_pcty\n";
        res.write(header);
        rows.forEach((r) => {
            res.write(`
                ${r.timestamp_utc},
                ${r.lat ?? ''},
                ${r.lon ?? ''},
                ${r.temperature_c ?? ''},
                ${r.humidity_pct ?? ''}\n`
            );
        });
        res.end();
    }

   @Get('export.xlsx')//export xlsx
   async exportXlsx(@Res() res: Response,
   @Query() query: any) {
         const rows = await this.weatherService.findForExport(query);

         const workbook = new ExcelJS.Workbook();
         const sheet = workbook.addWorksheet('Weather');

         sheet.columns = [
            { header: 'timestamp_utc', key: 'timestamp_utc', width: 25 },
            { header: 'lat', key: 'lat', width: 10 },
            { header: 'lon', key: 'lon', width: 10 },
            { header: 'temperature_c', key: 'temperature_c', width: 15 },
            { header: 'humidity_pct', key: 'humidity_pct', width: 15 }, 
         ];

         rows.forEach((row) => sheet.addRow(row))
            
            res.setHeader(
                'Content-Type',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            );
            res.setHeader(
                'Content-Disposition',
                'attachment; filename=weather.xlsx',
            );

            await workbook.xlsx.write(res);
            res.end();
   }
}
