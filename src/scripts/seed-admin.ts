import { AppModule } from '../app.module';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { UsersService } from '../users/users.service';

async function bootstrap() {
    const appContext = await NestFactory.createApplicationContext(AppModule);

    const configService = appContext.get(ConfigService);
    const usersService = appContext.get(UsersService);

    const adminEmail = configService.get<string>('ADMIN_EMAIL');
    const adminPassword = configService.get<string>('ADMIN_PASSWORD');
    if(!adminEmail || !adminPassword) {
        console.error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in environment variables');
        await appContext.close();
        process.exit(1);
    }

    const existingAdmin = await usersService.findByEmail(adminEmail);
    if(existingAdmin) {
        console.log('Admin user already exists. Exiting.');
    }else{
        await usersService.create(adminEmail, adminPassword, 'admin');
        console.log('Admin user created successfully.');
    }
    await appContext.close();
    process.exit(0);
}

bootstrap().catch((err) => {
    console.error('Error during admin user seeding:', err);
    process.exit(1);
});