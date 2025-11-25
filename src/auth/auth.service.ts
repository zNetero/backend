import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
    constructor(
        private usersService: UsersService,
        private jwtService: JwtService,
    ) {}

    async validateUser(email: string,password: string) {
    const user = await this.usersService.validatePassword(email, password);
    if(!user) throw new UnauthorizedException('Invalid credentials');
    return user;
    }

    async login(email:string, password:string) {
        const user = await this.validateUser(email, password);
        const payload = {
            sub: user._id,
            email: user.email,
            role: user.role,
        };

        return {
            access_token: this.jwtService.sign(payload),
        };
    }
}
