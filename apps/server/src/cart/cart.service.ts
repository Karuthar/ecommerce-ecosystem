import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CartService {
  constructor(private prisma: PrismaService) {}

  private async getOrCreateCart(userId: string) {
    try {
      return await this.prisma.cart.create({ data: { userId } });
    } catch (e: any) {
      if (e?.code === 'P2002') {
        return await this.prisma.cart.findUniqueOrThrow({ where: { userId } });
      }
      throw e;
    }
  }

  private async getCartWithItems(userId: string) {
    const cart = await this.getOrCreateCart(userId);
    return this.prisma.cart.findUniqueOrThrow({
      where: { id: cart.id },
      include: {
        items: {
          include: { product: true },
        },
      },
    });
  }

  async getCart(userId: string) {
    const cart = await this.getCartWithItems(userId);
    return this.formatCart(cart);
  }

  async addToCart(userId: string, productId: string, quantity: number) {
    if (quantity < 1) throw new BadRequestException('Quantity must be at least 1');

    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!product || !product.isActive) throw new NotFoundException('Product not found');

    const cart = await this.getCartWithItems(userId);

    const existingItem = cart.items.find((item) => item.productId === productId);
    const newQty = (existingItem?.quantity || 0) + quantity;

    if (product.quantity < newQty) {
      throw new BadRequestException(`Only ${product.quantity} items available`);
    }

    if (existingItem) {
      await this.prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newQty },
      });
    } else {
      await this.prisma.cartItem.create({
        data: { cartId: cart.id, productId, quantity },
      });
    }

    return this.getCart(userId);
  }

  async updateQuantity(userId: string, itemId: string, quantity: number) {
    if (quantity < 1) throw new BadRequestException('Quantity must be at least 1');

    const cart = await this.getCartWithItems(userId);
    const item = cart.items.find((i) => i.id === itemId);
    if (!item) throw new NotFoundException('Cart item not found');

    if (item.product.quantity < quantity) {
      throw new BadRequestException(`Only ${item.product.quantity} items available`);
    }

    await this.prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity },
    });

    return this.getCart(userId);
  }

  async removeFromCart(userId: string, itemId: string) {
    const cart = await this.getCartWithItems(userId);
    const item = cart.items.find((i) => i.id === itemId);
    if (!item) throw new NotFoundException('Cart item not found');

    await this.prisma.cartItem.delete({ where: { id: itemId } });
    return this.getCart(userId);
  }

  async clearCart(userId: string) {
    const cart = await this.getOrCreateCart(userId);
    await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    return this.getCart(userId);
  }

  private formatCart(cart: any) {
    const items = cart.items.map((item: any) => ({
      id: item.id,
      productId: item.productId,
      productName: item.product.name,
      productImage: item.product.imageUrls?.[0] || null,
      price: item.product.price,
      currency: item.product.currency,
      quantity: item.quantity,
      total: item.product.price * item.quantity,
      availableStock: item.product.quantity,
    }));

    const totalItems = items.reduce((sum: number, item: any) => sum + item.quantity, 0);
    const totalAmount = items.reduce((sum: number, item: any) => sum + item.total, 0);

    return {
      id: cart.id,
      items,
      totalItems,
      totalAmount,
      currency: items[0]?.currency || 'DEBIT',
    };
  }
}