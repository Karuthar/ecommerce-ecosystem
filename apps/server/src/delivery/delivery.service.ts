import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { VehicleType, ServiceCategory } from '../generated/prisma/enums';

const STARTER_HELD_ORDER_CAP = 5;
const SHOPPING_STAKE_THRESHOLD = 500;

const VEHICLE_CAPABILITIES: Record<VehicleType, ServiceCategory[]> = {
  ON_FOOT: ['FAST_ERRAND'],
  BICYCLE: ['FAST_ERRAND'],
  E_SCOOTER: ['FAST_ERRAND'],
  MOTORCYCLE_BODA: ['FAST_ERRAND', 'SHOPPING'],
  KEKE: ['FAST_ERRAND', 'SHOPPING'],
  TUK_TUK: ['FAST_ERRAND', 'SHOPPING'],
  SEDAN: ['SHOPPING', 'TAXI_CARHIRE'],
  HATCHBACK: ['SHOPPING', 'TAXI_CARHIRE'],
  OMNIVAN: ['SHOPPING', 'TAXI_CARHIRE'],
  BUS: ['TAXI_CARHIRE'],
  PICKUP: ['SHOPPING', 'HEAVY_TRANSPORT'],
  LIGHT_TRUCK: ['HEAVY_TRANSPORT'],
  HEAVY_TRUCK: ['HEAVY_TRANSPORT'],
  ANIMAL_CARRIER: ['HEAVY_TRANSPORT'],
  REFRIGERATED_VAN: ['SHOPPING', 'HEAVY_TRANSPORT'],
};

@Injectable()
export class DeliveryService {
  constructor(
    private prisma: PrismaService,
    private walletService: WalletService,
  ) {}

  async registerRider(userId: string, vehicleType?: string) {
    const vt = (vehicleType?.toUpperCase() as VehicleType) || 'BICYCLE';
    const caps = VEHICLE_CAPABILITIES[vt] || ['FAST_ERRAND'];

    const existing = await this.prisma.riderProfile.findUnique({ where: { userId } });
    if (existing) return existing;
    return this.prisma.riderProfile.create({
      data: { userId, vehicleType: vt, capabilities: caps },
    });
  }

  async myRiderProfile(userId: string) {
    return this.prisma.riderProfile.findUnique({ where: { userId } });
  }

  async updateRiderLocation(userId: string, lat: number, lng: number, isAvailable?: boolean) {
    await this.registerRider(userId);
    return this.prisma.riderProfile.update({
      where: { userId },
      data: { currentLat: lat, currentLng: lng, ...(isAvailable !== undefined ? { isAvailable } : {}) },
    });
  }

  async availableDeliveries(riderId: string) {
    const rider = await this.prisma.riderProfile.findUnique({ where: { userId: riderId } });
    if (!rider) throw new BadRequestException('You are not registered as a rider');

    const capabilities = rider.capabilities ?? [];
    const list = await this.prisma.delivery.findMany({
      where: {
        riderId: null,
        status: 'PENDING',
        order: { orderCategory: { in: capabilities } },
      },
      orderBy: { createdAt: 'asc' },
      include: {
        order: { include: { items: true } },
      },
    });
    return list.map((d) => this.decorateDelivery(d));
  }

  async claimDelivery(riderId: string, deliveryId: string) {
    const rider = await this.prisma.riderProfile.findUnique({ where: { userId: riderId } });
    if (!rider) throw new BadRequestException('You are not registered as a rider');
    if (rider.isBanned) throw new BadRequestException('Your rider account is banned');

    if (rider.tier === 'STARTER' && rider.heldOrderCount >= STARTER_HELD_ORDER_CAP) {
      throw new BadRequestException(
        `Starter riders can hold at most ${STARTER_HELD_ORDER_CAP} deliveries. Upgrade to accept more.`,
      );
    }

    const delivery = await this.prisma.delivery.findUnique({
      where: { id: deliveryId },
      include: { order: true },
    });
    if (!delivery) throw new NotFoundException('Delivery not found');
    if (delivery.riderId) throw new BadRequestException('Delivery already claimed');
    if (delivery.status !== 'PENDING') throw new BadRequestException('Delivery is not available');

    if (!rider.capabilities.includes(delivery.order.orderCategory)) {
      throw new BadRequestException(
        `This delivery requires ${delivery.order.orderCategory} capability. Your profile supports: ${rider.capabilities.join(', ')}`,
      );
    }

    if (delivery.order.orderCategory === 'SHOPPING' && rider.tier === 'STARTER') {
      throw new BadRequestException(
        `SHOPPING deliveries require KSh ${SHOPPING_STAKE_THRESHOLD} stake (UPGRADED_STAKED tier). Current stake: KSh ${rider.stakeBalance}`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const fresh = await tx.delivery.findUnique({ where: { id: deliveryId } });
      if (!fresh || fresh.riderId) throw new BadRequestException('Delivery already claimed');

      const updated = await tx.delivery.update({
        where: { id: deliveryId },
        data: { riderId, status: 'ASSIGNED' },
      });
      await tx.order.update({ where: { id: delivery.orderId }, data: { status: 'ASSIGNED' } });

      const escrow = await tx.escrow.findUnique({ where: { orderId: delivery.orderId } });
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
    const list = await this.prisma.delivery.findMany({
      where: { riderId },
      orderBy: { createdAt: 'desc' },
      include: { order: { include: { items: true } } },
    });
    return list.map((d) => this.decorateDelivery(d));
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
    if (rider.tier === 'UPGRADED_STAKED') throw new BadRequestException('Already upgraded');

    if (stakeAmount > 0) {
      await this.walletService.debitWallet(userId, stakeAmount, 'Rider stake deposit', userId);
    }

    const newStake = rider.stakeBalance + stakeAmount;
    const newTier = newStake >= SHOPPING_STAKE_THRESHOLD ? 'UPGRADED_STAKED' : rider.tier;

    await this.prisma.riderProfile.update({
      where: { userId },
      data: { tier: newTier, stakeBalance: { increment: stakeAmount } },
    });

    return this.prisma.riderProfile.findUnique({ where: { userId } });
  }

  /** Add a compact parent-order summary to the delivery (for rider cards). */
  private decorateDelivery(d: any) {
    const order = d.order;
    if (!order) return d;
    const description =
      order.items && order.items.length > 0
        ? order.items
            .map((it: any) => `${it.productName} × ${it.quantity}`)
            .join(', ')
            .slice(0, 80)
        : undefined;

    return {
      ...d,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        orderCategory: order.orderCategory,
        goodsAmount: order.goodsAmount,
        deliveryFee: order.deliveryFee,
        distanceKm: order.distanceKm,
        description,
      },
    };
  }
}