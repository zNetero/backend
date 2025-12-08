import { Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { WeatherLog } from './schemas/weather.schema';
import { FilterWeatherDto } from './dto/filter-weather.dto';

const FORTALEZA_LOCATION = {
  name: 'Fortaleza',
  state: 'Ceará',
  country: 'Brazil',
  lat: -3.73,
  lon: -38.52,
  timezone: 'America/Fortaleza',
};

const CIDADES_BR = [
  { name: 'São Paulo', lat: -23.55, lon: -46.63 },
  { name: 'Rio de Janeiro', lat: -22.90, lon: -43.20 },
  { name: 'Belo Horizonte', lat: -19.91, lon: -43.94 },
  { name: 'Salvador', lat: -12.97, lon: -38.51 },
  { name: 'Manaus', lat: -3.12, lon: -60.02 },
];


const randomCity = (cities: { name: string; lat: number; lon: number }[]) => {
  const index = Math.floor(Math.random() * cities.length);
  return cities[index];
}

@Injectable()
export class WeatherService {
  constructor(
    @InjectModel(WeatherLog.name)
    private weatherModel: Model<WeatherLog>,
    private readonly http: HttpService,
  ) { }

  async create(payload: any) { // created with idempotency check
    const requestId = payload?.meta?.request_id;
    if (requestId) {
      const exists = await this.weatherModel.findOne({ 'meta.request_id': requestId });
      if (exists) return exists;
    }
    const created = new this.weatherModel(payload);
    return created.save();
  }

  async findAll(query: any) { // logs retrieval with filters
    const {
      date_from,
      date_to,
      limit = 100,
      page = 1,
      minTemp,
      maxTemp,
      lat,
      lon,
    } = query;

    const filters: any = {};

    if (date_from || date_to) {
      filters.timestamp_utc = {};
      if (date_from) filters.timestamp_utc.$gte = date_from;
      if (date_to) filters.timestamp_utc.$lte = date_to;
    }

    if (minTemp || maxTemp) {
      filters['data.temperature_c'] = {};
      if (minTemp) filters['data.temperature_c'].$gte = Number(minTemp);
      if (maxTemp) filters['data.temperature_c'].$lte = Number(maxTemp);
    }

    if (lat) {
      filters['location.lat'] = Number(lat);
    }

    if (lon) {
      filters['location.lon'] = Number(lon);
    }

    return this.weatherModel
      .find(filters)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
  }

  async findForExport(query: any) { // fetch for export
    const docs = await this.findAll(query);
    return docs.map((doc) => ({
      timestamp_utc: doc.timestamp_utc,
      lat: doc.location?.lat,
      lon: doc.location?.lon,
      temperature_c: doc.data?.temperature_c,
      humidity_pct: doc.data?.humidity_pct,
    }));
  }

  async getInsights(query: any) {
    const days = Number(query.days ?? 3);

    const now = new Date();
    const fromDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    const fromIso = fromDate.toISOString();

    const docs = await this.weatherModel
      .find({ timestamp_utc: { $gte: fromIso } })
      .sort({ timestamp_utc: 1 })
      .exec();

    if (!docs.length) {
      return {
        period_days: days,
        stats: null,
        trend: null,
        comfort: null,
        summary: 'No data available',
      };
    }

    const temps: number[] = [];
    const hums: number[] = [];

    docs.forEach((doc) => {
      const t = doc.data?.temperature_c;
      const h = doc.data?.humidity_pct;

      if (typeof t === 'number') temps.push(t);
      if (typeof h === 'number') hums.push(h);
    });

    const avg = (arr: number[]) =>
      arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;

    const avgTemp = avg(temps);
    const avgHum = avg(hums);
    const minTemp = temps.length ? Math.min(...temps) : null;
    const maxTemp = temps.length ? Math.max(...temps) : null;

    // comparing first half with last half
    let tempTrend: 'warming' | 'cooling' | 'stable' | null = null;
    let tempDelta: number | null = null;

    if (temps.length >= 4) {
      const mid = Math.floor(temps.length / 2);
      const firstAvg = avg(temps.slice(0, mid))!;
      const lastAvg = avg(temps.slice(mid))!;
      tempDelta = Number((lastAvg - firstAvg).toFixed(2));

      if (tempDelta > 1) tempTrend = 'warming';
      else if (tempDelta < -1) tempTrend = 'cooling';
      else tempTrend = 'stable';
    }

    let comfortScore: number | null = null;
    let comfortCategory: string | null = null;

    if (avgTemp != null && avgHum != null) {
      const tempPenalty = Math.min(Math.abs(avgTemp - 24) * 3, 60);
      const humPenalty = Math.min(Math.abs(avgHum - 50) * 2, 40);
      comfortScore = Math.max(0, 100 - (tempPenalty + humPenalty));
      comfortScore = Number(comfortScore.toFixed(0));

      if (comfortScore >= 80) comfortCategory = 'very comfortable';
      else if (comfortScore >= 60) comfortCategory = 'comfortable';
      else if (comfortScore >= 40) comfortCategory = 'uncomfortable';
      else comfortCategory = 'very uncomfortable';
    }

    const summaryParts: string[] = [];

    if (avgTemp != null) {
      summaryParts.push(`Average temperature is ${avgTemp.toFixed(1)} °C in the last ${days} days. `);
    }
    if (tempTrend && tempDelta != null) {
      if (tempTrend === 'warming') {
        summaryParts.push(`Tendency of warming (increase of ${tempDelta} °C). `);
      } else if (tempTrend === 'cooling') {
        summaryParts.push(`Tendency of cooling (drop of ${tempDelta} °C). `);
      } else {
        summaryParts.push(`Temperature stable. `);
      }
    }

    const summary = summaryParts.join('');

    return {
      period_days: days,
      stats: {
        count: docs.length,
        avg_temperature_c: avgTemp,
        avg_humidity_pct: avgHum,
        min_temperature_c: minTemp,
        max_temperature_c: maxTemp,
      },
      trend: {
        temperature_trend: tempTrend,
        temperature_delta: tempDelta,
      },
      comfort: {
        score: comfortScore,
        category: comfortCategory,
      },
      summary,
    };
  }

  async fetchFortalezaCurrentAndStore() {
    const url = 'https://api.open-meteo.com/v1/forecast';

    const params = {
      latitude: FORTALEZA_LOCATION.lat,
      longitude: FORTALEZA_LOCATION.lon,
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m',
      timezone: FORTALEZA_LOCATION.timezone,
    };

    const { data } = await firstValueFrom(this.http.get(url, { params }));

    const current = data.current;

    const payload = {
      timestamp_utc: current.time,
      location: {
        lat: FORTALEZA_LOCATION.lat,
        lon: FORTALEZA_LOCATION.lon,
        name: FORTALEZA_LOCATION.name,
        state: FORTALEZA_LOCATION.state,
        country: FORTALEZA_LOCATION.country,
        timezone: FORTALEZA_LOCATION.timezone,
      },
      data: {
        temperature_c: current.temperature_2m,
        humidity_pct: current.relative_humidity_2m,
        apparent_temperature_c: current.apparent_temperature,
        wind_speed_ms: current.wind_speed_10m,
      },
      meta: {
        provider: 'open-meteo',
        request_id: `open-meteo-${current.time}-fortaleza`,
      },
    };

    return this.create(payload);
  }


  async fetchRandomCityAndStore() {
    const city = randomCity(CIDADES_BR);

    const { data } = await firstValueFrom(
      this.http.get('https://api.open-meteo.com/v1/forecast', {
        params: {
          latitude: city.lat,
          longitude: city.lon,
          current: 'temperature_2m,relative_humidity_2m',
          timezone: 'America/Fortaleza',
        },
      })
    );

    const current = data.current;

    const payload = {
      timestamp_utc: current.time,
      location: {
        name: city.name,
        lat: city.lat,
        lon: city.lon,
        country: 'Brazil',
        state: 'Ceará',
      },
      data: {
        temperature_c: current.temperature_2m,
        humidity_pct: current.relative_humidity_2m,
      },
      meta: {
        provider: 'open-meteo',
        request_id: `open-meteo-${city.name}-${current.time}`,
      },
    };

    return this.create(payload);
  }
}
