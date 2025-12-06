import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@Controller('api/users')
export class UsersController {
    constructor(private usersService: UsersService) {}

    @Post()
    async create(@Body() dto: CreateUserDto) {
        const user = await this.usersService.create(dto.email, dto.password, dto.role);
        const obj = user.toObject();
        delete (obj as any).password;
        return obj;
    }

    @Get()
    async findAll(@Query('page') page = '1',
    @Query('limit') limit = '50') {
        return this.usersService.findAll(Number(limit), Number(page));
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        const user = await this.usersService.findById(id);
        const obj = user.toObject();
        delete (obj as any).password;
    @Put(':id')
    async update(@Param('id') id:string,
    @Body() dto: UpdateUserDto) {
        const result = await this.usersService.update(id, dto);
        const obj = result.toObject();
        delete (obj as any).password;
        return obj;
    }
    @Body() dto: UpdateUserDto) {
        return this.usersService.update(id, dto as any);
    }

    @Delete(':id')
    async remove(@Param('id') id: string) {
        return this.usersService.remove(id);
    }
}
