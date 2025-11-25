import { Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { WeatherLog } from './schemas/weather.schema';

@Injectable()
export class WeatherService {
    constructor(@InjectModel(WeatherLog.name)
    private weatherModel: Model<WeatherLog>) {}

    async create(payload: any) {//created with idempotency check
        const requestId = payload?.meta?.request_id;
        if(requestId) {
            const exists = await this.weatherModel.findOne({ "meta.request_id": requestId });
            if(exists) return exists;
        }
        const created = new this.weatherModel(payload);
        return created.save();
    }

    async findAll(query: any) {//logs retrieval with filters
        const { date_from, date_to, limit = 100, page = 1 } = query;
        const filters: any = {};

        if(date_from || date_to) {
            filters.timestamp_utc = {};
            if(date_from) filters.timestamp_utc.$gte = date_from;
            if(date_to) filters.timestamp_utc.$lte = date_to;
        }

        return this.weatherModel
            .find(filters)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(Number(limit));
    }

    async findForExport(query: any) {//fetch for export
        const docs = await this.findAll(query);
        return docs.map((doc) => ({
            timestamp_utc: doc.timestamp_utc,
            lat: doc.location?.lat,
            lon: doc.location?.lon,
            temperature_c: doc.data?.temperature_c,
            humidity_pct: doc.data?.humidity_pct,
        }));
    }
}
