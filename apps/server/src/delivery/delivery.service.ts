import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DeliveryService {
  constructor(private prisma: PrismaService) {}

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

  async assignRider(riderId: string, deliveryId: string) {
    const delivery = await this.prisma.delivery.findUnique({ where: { id: deliveryId } });
    if (!delivery) throw new NotFoundException('Delivery not found');
    if (delivery.riderId) throw new BadRequestException('Delivery already assigned');

    const rider = await this.prisma.riderProfile.findUnique({ where: { userId: riderId } });
    if (!rider) throw new BadRequestException('You are not registered as a rider');

    await this.prisma.delivery.update({
      where: { id: deliveryId },
      data: { riderId, status: 'ASSIGNED' },
    });
    await this.prisma.order.update({
      where: { id: delivery.orderId },
      data: { status: 'ASSIGNED' },
    });
    return this.getDelivery(deliveryId);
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
    if (!['PICKED_UP', 'IN_TRANSIT', 'ACCEPTED'].includes(delivery.status))
      throw new BadRequestException('Cannot mark delivered');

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
}