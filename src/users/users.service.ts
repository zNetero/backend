import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { User } from './schemas/user.schema';
@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private userModel: Model<User>) { }

  async onModuleInit() {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) return;

    const exists = await this.userModel.findOne({ email }).exec();
    if (!exists) {
      const hashed = await bcrypt.hash(password, 10);
      await this.userModel.create({
        email,
        password: hashed,
        role: 'admin',
      });
    }
  }

  async create(email: string, plainPassword: string, role = 'user') {
    const existing = await this.userModel.findOne({ email }).exec();
    if (existing) {
      throw new BadRequestException('User with this email already exists')
    }
    const hashed = await bcrypt.hash(plainPassword, 10);
    const created = new this.userModel({ email, password: hashed, role });
    return created.save();
  }

  async createIfNotExists(email: string, plainPassword: string, role = 'user') {
    const existing = await this.userModel.findOne({ email }).exec();
    if (existing) return existing;
    return this.create(email, plainPassword, role);
  }

  async findAll(limit = 50, page = 1) {
    const skip = (page - 1) * limit;
    return this.userModel.find().skip(skip).limit(limit).select('-password').exec();
  }

  async findById(id: string) {
    const user = await this.userModel.findById(id).select('-password').exec();
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findByEmail(email: string) {
    return this.userModel.findOne({ email }).exec();
  }

  async update(id: string, data: Partial<{ email: string; password: string; role: string }>) {
    const user = await this.userModel.findById(id).exec();
    if (!user) throw new NotFoundException('User not found');

    if (data.password) {
      user.password = await bcrypt.hash(data.password, 10);
    }
    if (data.email) user.email = data.email;
    if (data.role) user.role = data.role;

    await user.save();
    const saved = (user as any).toObject();
    delete saved.password;
    return saved;
  }

  async remove(id: string) {
    const user = await this.userModel.findByIdAndDelete(id).exec();
    if (!user) throw new NotFoundException('User not found');
    const obj = (user as any).toObject();
    delete obj.password;
    return obj;
  }

  async validatePassword(email: string, plain: string) {
    const user = await this.userModel.findOne({ email }).exec();
    if (!user) return null;
    const ok = await bcrypt.compare(plain, user.password);
    return ok ? user : null;
  }
}