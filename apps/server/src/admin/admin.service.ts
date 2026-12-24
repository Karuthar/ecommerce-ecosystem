import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EscrowService } from '../escrow/escrow.service';

@Injectable()
export class AdminService {
  constructor(
    private prisma: PrismaService,
    private escrowService: EscrowService,
  ) {}

  private async assertAdmin(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== 'ADMIN') {
      throw new ForbiddenException('Admin access required');
    }
  }

  async allUsers(adminId: string) {
    await this.assertAdmin(adminId);
    return this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        isActive: true,
        isKYCVerified: true,
        createdAt: true,
      },
    });
  }

  async stats(adminId: string) {
    await this.assertAdmin(adminId);

    const [
      totalUsers,
      totalSellers,
      totalRiders,
      totalOrders,
      completedOrders,
      totalEscrows,
      disputedEscrows,
      feeAgg,
      volumeAgg,
      reserve,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { role: 'SELLER' } }),
      this.prisma.user.count({ where: { role: 'DELIVERY_PARTNER' } }),
      this.prisma.order.count(),
      this.prisma.order.count({ where: { status: 'COMPLETED' } }),
      this.prisma.escrow.count(),
      this.prisma.escrow.count({ where: { status: 'DISPUTED' } }),
      this.prisma.escrowPayee.aggregate({
        where: { role: 'PLATFORM', released: true },
        _sum: { amount: true },
      }),
      this.prisma.escrow.aggregate({
        where: { status: 'RELEASED' },
        _sum: { totalAmount: true },
      }),
      this.prisma.lossReserve.findFirst(),
    ]);

    return {
      totalUsers,
      totalSellers,
      totalRiders,
      totalOrders,
      completedOrders,
      totalEscrows,
      disputedEscrows,
      totalPlatformFeesCollected: feeAgg._sum.amount || 0,
      totalEscrowVolume: volumeAgg._sum.totalAmount || 0,
      lossReserveBalance: reserve?.balance || 0,
    };
  }

  async disputedEscrows(adminId: string) {
    await this.assertAdmin(adminId);
    return this.prisma.escrow.findMany({
      where: { status: 'DISPUTED' },
      orderBy: { disputedAt: 'desc' },
    });
  }

  async resolveDispute(adminId: string, escrowId: string, refundBuyer: boolean) {
    await this.assertAdmin(adminId);
    return this.escrowService.resolveEscrow(escrowId, refundBuyer);
  }

  async reportTheft(adminId: string, orderId: string, deliveryId: string, riderId: string, amountLost: number, description: string) {
    await this.assertAdmin(adminId);
    await this.prisma.theftReport.create({
      data: { orderId, deliveryId, riderId, reportedBy: adminId, description, amountLost },
    });
    await this.prisma.riderProfile.update({ where: { userId: riderId }, data: { isBanned: true } });
    const absorption = await this.escrowService.absorbTheft(orderId, amountLost, riderId);
    await this.prisma.theftReport.updateMany({
      where: { orderId, resolved: false },
      data: { resolved: true, resolvedAt: new Date() },
    });
    return absorption;
  }
}