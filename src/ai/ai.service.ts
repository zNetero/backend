import { Injectable } from '@nestjs/common';

export class AiService {
    calculateBasicStats(data: any[]) {
        if(!data.length) return null;

        const temperatures = data.map(d => d.temperature_c);
        const humidity = data.map(d => d.humidity_p);

        const avg = (arr: number[]) => arr.reduce((a,b) => a+b,0) / arr.length;
        const min = (arr: number[]) => Math.min(...arr);
        const max = (arr: number[]) => Math.max(...arr);

        return {
            temperature: {
                min: min(temperatures),
                max: max(temperatures),
                avg: avg(temperatures).toFixed(2),
            },
            humidity: {
                min: min(humidity),
                max: max(humidity),
                avg: avg(humidity).toFixed(2),
            },
        };
    }

    calculateTrends(data: any[]) {
        if(data.length < 2) return null;

        const last = data[data.length - 1];
        const previous = data[data.length - 2];

        return {
            temperature_trend:
                last.temperature_c > previous.temperature_c ? 'rising' :
                last.temperature_c < previous.temperature_c ? 'falling' :
                'stable',
            humidity_trend:
                last.humidity_p > previous.humidity_p ? 'rising' :
                last.humidity_p < previous.humidity_p ? 'falling' :
                'stable', 
        };
    }

    detectAnomalies(data: any[]) {
        if(!data.length) return null;

        const temperatures = data.map(d => d.temperature_c);
        const avg = temperatures.reduce((a,b) => a+b,0) / temperatures.length;

        const std = Math.sqrt(temperatures
            .map(t => (t - avg) ** 2).reduce((a,b) => a+b,0) /temperatures.length,
        );

        const threshold = std * 1.5;
        
        const anomalies = data.filter(d => Math.abs(d.temperature_c - avg) > threshold);

        return {
            std: std.toFixed(2),
            threshold: threshold.toFixed(2),
            count: anomalies.length,
            anomalies,
        };
    }

    generateInsights(data: any[]) {
        return {
            stats: this.calculateBasicStats(data),
            trends: this.calculateTrends(data),
            anomalies: this.detectAnomalies(data),
        };
    }
}