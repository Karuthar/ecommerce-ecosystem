import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PricingService, FAST_ERRAND_GOODS_CAP } from '../pricing/pricing.service';

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private pricing: PricingService,
  ) {}

  async checkout(userId: string, shippingAddress?: any, notes?: string, distanceKm: number = 0, isPeak: boolean = false) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: { items: { include: { product: true } } },
    });

    if (!cart || cart.items.length === 0) throw new BadRequestException('Cart is empty');

    for (const item of cart.items) {
      if (item.product.quantity < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for ${item.product.name}. Only ${item.product.quantity} available.`,
        );
      }
    }

    const goodsAmount = cart.items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const category = this.pricing.chooseCategory(goodsAmount);

    let deliveryFee: number;
    let platformFee: number;
    let totalAmount: number;

    if (category === 'FAST_ERRAND') {
      const q = this.pricing.quoteFastErrand(goodsAmount, distanceKm);
      deliveryFee = q.deliveryFee;
      platformFee = q.platformShare + q.lossReserve + q.buyerLoyalty; // all "non-rider" pieces counted as fee
      totalAmount = q.totalAmount;
    } else {
      const q = this.pricing.quoteShopping(goodsAmount, distanceKm, isPeak);
      deliveryFee = q.deliveryFee;
      platformFee = q.platformFee;
      totalAmount = q.totalAmount;
    }

    const orderNumber = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const order = await this.prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          userId,
          orderType: 'MARKETPLACE',
          orderCategory: category,
          totalAmount,
          goodsAmount,
          deliveryFee,
          distanceKm,
          isPeak,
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

      await tx.delivery.create({ data: { orderId: newOrder.id, status: 'PENDING' } });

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

  async createErrandOrder(
    userId: string,
    errandDescription: string,
    estimatedGoodsAmount: number,
    distanceKm: number = 0,
    isPeak: boolean = false,
    shippingAddress?: any,
    notes?: string,
  ) {
    if (!errandDescription || errandDescription.trim().length === 0) {
      throw new BadRequestException('Errand description is required');
    }
    if (estimatedGoodsAmount <= 0) {
      throw new BadRequestException('Estimated goods amount must be greater than 0');
    }

    const category = this.pricing.chooseCategory(estimatedGoodsAmount);

    let deliveryFee: number;
    let platformFee: number;
    let totalAmount: number;

    if (category === 'FAST_ERRAND') {
      const q = this.pricing.quoteFastErrand(estimatedGoodsAmount, distanceKm);
      deliveryFee = q.deliveryFee;
      platformFee = q.platformShare + q.lossReserve + q.buyerLoyalty;
      totalAmount = q.totalAmount;
    } else {
      const q = this.pricing.quoteShopping(estimatedGoodsAmount, distanceKm, isPeak);
      deliveryFee = q.deliveryFee;
      platformFee = q.platformFee;
      totalAmount = q.totalAmount;
    }

    const orderNumber = `ERR-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const order = await this.prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          userId,
          orderType: 'ERRAND',
          orderCategory: category,
          totalAmount,
          goodsAmount: estimatedGoodsAmount,
          deliveryFee,
          distanceKm,
          isPeak,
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

      await tx.delivery.create({ data: { orderId: newOrder.id, status: 'PENDING' } });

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