import {IsOptional, IsNumberString, IsString } from 'class-validator';

export class FilterWeatherDto {
    @IsOptional()
    @IsString()
    startDate?: string;

    @IsOptional()
    @IsString()
    endDate?: string;

    @IsOptional()
    @IsNumberString()
    minTemp?: string;

    @IsOptional()
    @IsNumberString()
    maxTemp?: string;

    @IsOptional()
    @IsNumberString()
    lat?: string;

    @IsOptional()
    @IsNumberString()
    lon?: string;

    @IsOptional()
    @IsNumberString()
    limit?: string;

    @IsOptional()
    @IsNumberString()
    offset?: string;
}