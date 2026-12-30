import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  async create(sellerId: string, input: any) {
    if (!input.name) throw new BadRequestException('Name is required');
    if (input.price == null || input.price <= 0) throw new BadRequestException('Price must be positive');
    if (!input.category) throw new BadRequestException('Category is required');

    return this.prisma.product.create({
      data: {
        name: input.name,
        description: input.description || null,
        price: input.price,
        currency: input.currency || 'DEBIT',
        category: input.category,
        subCategory: input.subCategory || null,
        quantity: input.quantity ?? 0,
        imageUrls: input.imageUrls || [],
        isActive: input.isActive ?? true,
        isDigital: input.isDigital ?? false,
        sellerId,
      },
    });
  }

  async findAll(filters?: { category?: string; search?: string }) {
    const where: any = { isActive: true };
    if (filters?.category) where.category = filters.category;
    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }
    return this.prisma.product.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async myProducts(sellerId: string) {
    return this.prisma.product.findMany({
      where: { sellerId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async update(id: string, sellerId: string, input: any) {
    const product = await this.findOne(id);
    if (product.sellerId !== sellerId) throw new BadRequestException('Not your product');
    return this.prisma.product.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.price !== undefined ? { price: input.price } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.subCategory !== undefined ? { subCategory: input.subCategory } : {}),
        ...(input.quantity !== undefined ? { quantity: input.quantity } : {}),
        ...(input.imageUrls !== undefined ? { imageUrls: input.imageUrls } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
  }

  async remove(id: string, sellerId: string) {
    const product = await this.findOne(id);
    if (product.sellerId !== sellerId) throw new BadRequestException('Not your product');
    return this.prisma.product.delete({ where: { id } });
  }
}