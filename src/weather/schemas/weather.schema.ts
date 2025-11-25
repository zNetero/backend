import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class WeatherLog extends Document {
    @Prop() schema_version: string;

    @Prop() source: string;

    @Prop({ type: Object })
    location: {
        city?: string;
        lat?: number;
        lon?: number;
        timezone?: string;
    };

    @Prop() timestamp_utc: string;

    @Prop({ type: Object })
    data: {
        temperature_c?: number;
        humidity_pct?: number;
        wind_speed_m_s?: number;
        cloud_cover_pct?: number;
        precipitation_probability_pct?: number;
        [key: string]: any;
    };

    @Prop({ type: Object })
    meta: {
        request_id?: string;
        raw_response?: any;
    };
}

export const WeatherLogSchema = SchemaFactory.createForClass(WeatherLog);