import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const PLATFORM_FEE_RATE = 0.08;

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  // Flow B — marketplace checkout from cart
  async checkout(userId: string, shippingAddress?: any, notes?: string) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: { items: { include: { product: true } } },
    });

    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    for (const item of cart.items) {
      if (item.product.quantity < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for ${item.product.name}. Only ${item.product.quantity} available.`,
        );
      }
    }

    const goodsAmount = cart.items.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0,
    );
    const deliveryFee = 0; // set when delivery is arranged
    const platformFee = Math.round(goodsAmount * PLATFORM_FEE_RATE * 100) / 100;
    const totalAmount = goodsAmount + deliveryFee + platformFee;
    const orderNumber = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const order = await this.prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          userId,
          orderType: 'MARKETPLACE',
          totalAmount,
          goodsAmount,
          deliveryFee,
          platformFee,
          shippingAddress: shippingAddress || null,
          notes: notes || null,
          status: 'PENDING',
          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              productName: item.product.name,
              quantity: item.quantity,
              price: item.product.price,
              total: item.product.price * item.quantity,
              isErrand: false,
            })),
          },
        },
        include: { items: true },
      });

      // Create a delivery record (unassigned) so the delivery module can assign a rider
      await tx.delivery.create({
        data: { orderId: newOrder.id, status: 'PENDING' },
      });

      for (const item of cart.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { quantity: { decrement: item.quantity } },
        });
      }

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      return newOrder;
    });

    return order;
  }

  // Flow A — errand order: shopper sends a rider to buy unspecified goods
  async createErrandOrder(
    userId: string,
    errandDescription: string,
    estimatedGoodsAmount: number,
    deliveryFee: number,
    shippingAddress?: any,
    notes?: string,
  ) {
    if (!errandDescription || errandDescription.trim().length === 0) {
      throw new BadRequestException('Errand description is required');
    }
    if (estimatedGoodsAmount <= 0) {
      throw new BadRequestException('Estimated goods amount must be greater than 0');
    }
    if (deliveryFee < 0) {
      throw new BadRequestException('Delivery fee cannot be negative');
    }

    const platformFee =
      Math.round((estimatedGoodsAmount + deliveryFee) * PLATFORM_FEE_RATE * 100) / 100;
    const totalAmount = estimatedGoodsAmount + deliveryFee + platformFee;
    const orderNumber = `ERR-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const order = await this.prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          userId,
          orderType: 'ERRAND',
          totalAmount,
          goodsAmount: estimatedGoodsAmount,
          deliveryFee,
          platformFee,
          shippingAddress: shippingAddress || null,
          notes: notes || null,
          status: 'PENDING',
          items: {
            create: [
              {
                productName: errandDescription,
                quantity: 1,
                price: estimatedGoodsAmount,
                total: estimatedGoodsAmount,
                isErrand: true,
                errandNotes: errandDescription,
              },
            ],
          },
        },
        include: { items: true },
      });

      await tx.delivery.create({
        data: { orderId: newOrder.id, status: 'PENDING' },
      });

      return newOrder;
    });

    return order;
  }

  async myOrders(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      include: { items: true, escrow: true, delivery: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(orderId: string, userId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, escrow: true, delivery: true },
    });

    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new BadRequestException('You can only view your own orders');

    return order;
  }

  async cancelOrder(orderId: string, userId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, escrow: true },
    });

    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new BadRequestException('You can only cancel your own orders');
    if (order.status !== 'PENDING' && order.status !== 'PROCESSING') {
      throw new BadRequestException('Only pending or processing orders can be cancelled');
    }
    if (order.escrow && order.escrow.status === 'RELEASED') {
      throw new BadRequestException('Cannot cancel an order whose escrow is already released');
    }

    return this.prisma.$transaction(async (tx) => {
      // Restore product stock for marketplace items only
      for (const item of order.items) {
        if (item.productId) {
          await tx.product.update({
            where: { id: item.productId },
            data: { quantity: { increment: item.quantity } },
          });
        }
      }

      return tx.order.update({
        where: { id: orderId },
        data: { status: 'CANCELLED', cancelledAt: new Date() },
        include: { items: true },
      });
    });
  }
}