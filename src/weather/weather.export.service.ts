import { Injectable } from '@nestjs/common';
import * as XLSX from 'xlsx';

@Injectable() 
export class WeatherExportService {
    generateCSV(data: any[]): string {
        const header = Object.keys(data[0] ?? {});
        const csvRows = [
            header.join(','),
            ...data.map((item) => header.map((key) => item[key]).join(',')),
        ];
        return csvRows.join('\n');
    }

    generateXLSX(data: any[]): Buffer {
        const worksheet = XLSX.utils.json_to_sheet(data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'WeatherLogs');

        return XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });
    }
}