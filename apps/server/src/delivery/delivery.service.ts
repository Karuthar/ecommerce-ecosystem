import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';

const STARTER_HELD_ORDER_CAP = 5;

@Injectable()
export class DeliveryService {
  constructor(
    private prisma: PrismaService,
    private walletService: WalletService,
  ) {}

  async registerRider(userId: string, vehicleType?: string) {
    const existing = await this.prisma.riderProfile.findUnique({ where: { userId } });
    if (existing) return existing;
    return this.prisma.riderProfile.create({
      data: { userId, vehicleType: vehicleType || 'bicycle' },
    });
  }

  async updateRiderLocation(userId: string, lat: number, lng: number, isAvailable?: boolean) {
    await this.registerRider(userId);
    return this.prisma.riderProfile.update({
      where: { userId },
      data: { currentLat: lat, currentLng: lng, ...(isAvailable !== undefined ? { isAvailable } : {}) },
    });
  }

  async availableDeliveries() {
    return this.prisma.delivery.findMany({
      where: { riderId: null, status: 'PENDING' },
      orderBy: { createdAt: 'asc' },
    });
  }

  // Atomic claim: only one rider can win; starter riders capped at 5 concurrent held deliveries.
  async claimDelivery(riderId: string, deliveryId: string) {
    const rider = await this.prisma.riderProfile.findUnique({ where: { userId: riderId } });
    if (!rider) throw new BadRequestException('You are not registered as a rider');
    if (rider.isBanned) throw new BadRequestException('Your rider account is banned');
    if (rider.tier === 'STARTER' && rider.heldOrderCount >= STARTER_HELD_ORDER_CAP) {
      throw new BadRequestException(
        `Starter riders can hold at most ${STARTER_HELD_ORDER_CAP} deliveries. Upgrade to accept more.`,
      );
    }

    const delivery = await this.prisma.$transaction(async (tx) => {
      const d = await tx.delivery.findUnique({ where: { id: deliveryId } });
      if (!d) throw new NotFoundException('Delivery not found');
      if (d.riderId) throw new BadRequestException('Delivery already claimed');
      if (d.status !== 'PENDING') throw new BadRequestException('Delivery is not available');

      const updated = await tx.delivery.update({
        where: { id: deliveryId },
        data: { riderId, status: 'ASSIGNED' },
      });
      await tx.order.update({ where: { id: d.orderId }, data: { status: 'ASSIGNED' } });

      const escrow = await tx.escrow.findUnique({ where: { orderId: d.orderId } });
      if (escrow) {
        await tx.riderProfile.update({
          where: { userId: riderId },
          data: {
            heldOrderCount: { increment: 1 },
            heldEarnings: { increment: escrow.deliveryFee },
          },
        });
      }
      return updated;
    });

    return delivery;
  }

  async acceptDelivery(userId: string, deliveryId: string) {
    const delivery = await this.prisma.delivery.findUnique({ where: { id: deliveryId } });
    if (!delivery) throw new NotFoundException('Delivery not found');
    if (delivery.riderId !== userId) throw new BadRequestException('Not assigned to you');
    if (delivery.status !== 'ASSIGNED') throw new BadRequestException('Cannot accept');

    await this.prisma.delivery.update({
      where: { id: deliveryId },
      data: { status: 'ACCEPTED', acceptedAt: new Date() },
    });
    await this.prisma.order.update({
      where: { id: delivery.orderId },
      data: { status: 'IN_TRANSIT' },
    });
    return this.getDelivery(deliveryId);
  }

  async markPickedUp(userId: string, deliveryId: string) {
    const delivery = await this.prisma.delivery.findUnique({ where: { id: deliveryId } });
    if (!delivery) throw new NotFoundException('Delivery not found');
    if (delivery.riderId !== userId) throw new BadRequestException('Not assigned to you');
    if (!['ACCEPTED', 'ASSIGNED'].includes(delivery.status)) throw new BadRequestException('Cannot mark picked up');

    return this.prisma.delivery.update({
      where: { id: deliveryId },
      data: { status: 'PICKED_UP', pickedUpAt: new Date() },
    });
  }

  async markDelivered(userId: string, deliveryId: string, receiptUrl?: string) {
    const delivery = await this.prisma.delivery.findUnique({ where: { id: deliveryId } });
    if (!delivery) throw new NotFoundException('Delivery not found');
    if (delivery.riderId !== userId) throw new BadRequestException('Not assigned to you');
    if (!['PICKED_UP', 'IN_TRANSIT', 'ACCEPTED'].includes(delivery.status)) {
      throw new BadRequestException('Cannot mark delivered');
    }

    await this.prisma.delivery.update({
      where: { id: deliveryId },
      data: { status: 'DELIVERED', deliveredAt: new Date(), receiptUrl },
    });
    await this.prisma.order.update({
      where: { id: delivery.orderId },
      data: { status: 'DELIVERED', isDelivered: true, deliveredAt: new Date() },
    });
    await this.prisma.riderProfile.update({
      where: { userId },
      data: { totalDeliveries: { increment: 1 } },
    });
    return this.getDelivery(deliveryId);
  }

  async myDeliveries(riderId: string) {
    return this.prisma.delivery.findMany({
      where: { riderId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getDelivery(deliveryId: string) {
    const delivery = await this.prisma.delivery.findUnique({ where: { id: deliveryId } });
    if (!delivery) throw new NotFoundException('Delivery not found');
    return delivery;
  }

  async upgradeRider(userId: string, stakeAmount: number) {
    if (stakeAmount < 0) throw new BadRequestException('Stake amount cannot be negative');
    const rider = await this.prisma.riderProfile.findUnique({ where: { userId } });
    if (!rider) throw new BadRequestException('Register as rider first');
    if (rider.tier === 'UPGRADED') throw new BadRequestException('Already upgraded');

    if (stakeAmount > 0) {
      await this.walletService.debitWallet(
        userId,
        stakeAmount,
        'Rider stake deposit',
        userId,
      );
    }

    await this.prisma.riderProfile.update({
      where: { userId },
      data: { tier: 'UPGRADED', stakeBalance: { increment: stakeAmount } },
    });

    return this.prisma.riderProfile.findUnique({ where: { userId } });
  }
}