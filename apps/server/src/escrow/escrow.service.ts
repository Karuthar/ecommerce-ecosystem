import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';

@Injectable()
export class EscrowService {
  constructor(
    private prisma: PrismaService,
    private walletService: WalletService,
  ) {}

  // Flow B: shopper buys listed products. Escrow funded from shopper wallet.
  // Seller portion credited to seller; rider portion credited to assigned rider.
  async createMarketplaceEscrow(userId: string, orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, escrow: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new BadRequestException('Not your order');
    if (order.escrow) throw new BadRequestException('Escrow already exists');

    await this.walletService.debitWallet(
      userId,
      order.totalAmount,
      `Escrow funding for order ${order.orderNumber}`,
      orderId,
    );

    const escrow = await this.prisma.escrow.create({
      data: {
        orderId,
        buyerId: userId,
        status: 'FUNDED',
        goodsAmount: order.goodsAmount,
        deliveryFee: order.deliveryFee,
        platformFee: order.platformFee,
        totalAmount: order.totalAmount,
        currency: order.currency,
      },
    });

    await this.prisma.order.update({
      where: { id: orderId },
      data: { isPaid: true, status: 'PROCESSING' },
    });

    return this.getEscrow(escrow.id);
  }

  // Flow A: errand. Shopper sends a rider to shop. No seller; rider is the payee.
  async createErrandEscrow(userId: string, orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { escrow: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new BadRequestException('Not your order');
    if (order.orderType !== 'ERRAND') throw new BadRequestException('Not an errand order');
    if (order.escrow) throw new BadRequestException('Escrow already exists');

    await this.walletService.debitWallet(
      userId,
      order.totalAmount,
      `Errand escrow funding for order ${order.orderNumber}`,
      orderId,
    );

    const escrow = await this.prisma.escrow.create({
      data: {
        orderId,
        buyerId: userId,
        status: 'FUNDED',
        goodsAmount: order.goodsAmount,
        deliveryFee: order.deliveryFee,
        platformFee: order.platformFee,
        totalAmount: order.totalAmount,
        currency: order.currency,
      },
    });

    await this.prisma.order.update({
      where: { id: orderId },
      data: { isPaid: true, status: 'PROCESSING' },
    });

    return this.getEscrow(escrow.id);
  }

  // Rider shops and submits actual goods cost. Creates invoice on the escrow.
  async issueInvoice(userId: string, escrowId: string, goodsAmount: number, deliveryFee?: number) {
    const escrow = await this.prisma.escrow.findUnique({ where: { id: escrowId } });
    if (!escrow) throw new NotFoundException('Escrow not found');
    if (escrow.status !== 'FUNDED') throw new BadRequestException(`Cannot invoice escrow in status ${escrow.status}`);

    const delivery = deliveryFee ?? escrow.deliveryFee;
    const platformFee = Math.round(((goodsAmount + delivery) * 0.08) * 100) / 100;
    const total = goodsAmount + delivery + platformFee;

    const updated = await this.prisma.escrow.update({
      where: { id: escrowId },
      data: {
        goodsAmount,
        deliveryFee: delivery,
        platformFee,
        totalAmount: total,
        status: 'INVOICED',
        invoiceIssuedAt: new Date(),
      },
    });

    return this.getEscrow(updated.id);
  }

  // Shopper acknowledges the invoice. Creates payee rows: seller (if marketplace), rider (if assigned), platform.
  async acknowledgeInvoice(userId: string, escrowId: string) {
    const escrow = await this.prisma.escrow.findUnique({
      where: { id: escrowId },
      include: { order: { include: { items: { include: { product: true } }, delivery: true } } },
    });
    if (!escrow) throw new NotFoundException('Escrow not found');
    if (escrow.buyerId !== userId) throw new BadRequestException('Only buyer can acknowledge');
    if (escrow.status !== 'INVOICED') throw new BadRequestException('No invoice to acknowledge');

    const order = escrow.order;
    const payees: { userId: string; amount: number; role: 'SELLER' | 'RIDER' | 'PLATFORM' }[] = [];

    if (order.orderType === 'MARKETPLACE' && order.items.length > 0) {
      const sellerId = order.items[0].product?.sellerId;
      if (sellerId) payees.push({ userId: sellerId, amount: escrow.goodsAmount, role: 'SELLER' });
    }

    const riderId = order.delivery?.riderId;
    if (riderId) payees.push({ userId: riderId, amount: escrow.deliveryFee, role: 'RIDER' });

    // Platform wallet: use a designated admin user. For now, skip if none found.
    const admin = await this.prisma.user.findFirst({ where: { role: 'ADMIN' } });
    if (admin) payees.push({ userId: admin.id, amount: escrow.platformFee, role: 'PLATFORM' });

    await this.prisma.escrowPayee.createMany({
      data: payees.map((p) => ({ escrowId, ...p })),
    });

    await this.prisma.escrow.update({
      where: { id: escrowId },
      data: { status: 'ACKNOWLEDGED', invoiceAcknowledgedAt: new Date() },
    });

    return this.getEscrow(escrowId);
  }

  // Buyer confirms delivery → release all payees into their wallets.
  async releaseEscrow(userId: string, escrowId: string) {
    const escrow = await this.prisma.escrow.findUnique({
      where: { id: escrowId },
      include: { payees: true },
    });
    if (!escrow) throw new NotFoundException('Escrow not found');
    if (escrow.buyerId !== userId) throw new BadRequestException('Only buyer can release');
    if (!['ACKNOWLEDGED', 'FUNDED'].includes(escrow.status))
      throw new BadRequestException(`Cannot release escrow in status ${escrow.status}`);

    for (const p of escrow.payees) {
      if (p.released) continue;
      await this.walletService.creditWallet(
        p.userId,
        p.amount,
        `Escrow release for order ${escrow.orderId}`,
        escrow.orderId,
        p.role === 'PLATFORM' ? 'COMMISSION' : 'ESCROW_RELEASE',
      );
      await this.prisma.escrowPayee.update({
        where: { id: p.id },
        data: { released: true, releasedAt: new Date() },
      });
    }

    await this.prisma.escrow.update({
      where: { id: escrowId },
      data: { status: 'RELEASED', releasedAt: new Date() },
    });

    await this.prisma.order.update({
      where: { id: escrow.orderId },
      data: { status: 'COMPLETED', isDelivered: true, deliveredAt: new Date(), completedAt: new Date() },
    });

    return this.getEscrow(escrowId);
  }

  async disputeEscrow(userId: string, escrowId: string, reason: string) {
    const escrow = await this.prisma.escrow.findUnique({ where: { id: escrowId } });
    if (!escrow) throw new NotFoundException('Escrow not found');
    if (escrow.buyerId !== userId) throw new BadRequestException('Only buyer can dispute');
    if (!['FUNDED', 'INVOICED', 'ACKNOWLEDGED'].includes(escrow.status))
      throw new BadRequestException(`Cannot dispute escrow in status ${escrow.status}`);

    await this.prisma.escrow.update({
      where: { id: escrowId },
      data: { status: 'DISPUTED', disputedAt: new Date(), releaseConditions: { reason } },
    });
    return this.getEscrow(escrowId);
  }

  async resolveEscrow(escrowId: string, refundBuyer: boolean) {
    const escrow = await this.prisma.escrow.findUnique({
      where: { id: escrowId },
      include: { payees: true },
    });
    if (!escrow) throw new NotFoundException('Escrow not found');
    if (escrow.status !== 'DISPUTED') throw new BadRequestException('Not disputed');

    if (refundBuyer) {
      await this.walletService.creditWallet(
        escrow.buyerId,
        escrow.totalAmount,
        `Escrow refund for order ${escrow.orderId}`,
        escrow.orderId,
        'REFUND',
      );
    } else {
      for (const p of escrow.payees) {
        if (p.released) continue;
        await this.walletService.creditWallet(
          p.userId,
          p.amount,
          `Escrow release after dispute for order ${escrow.orderId}`,
          escrow.orderId,
          p.role === 'PLATFORM' ? 'COMMISSION' : 'ESCROW_RELEASE',
        );
        await this.prisma.escrowPayee.update({ where: { id: p.id }, data: { released: true, releasedAt: new Date() } });
      }
    }

    await this.prisma.escrow.update({
      where: { id: escrowId },
      data: { status: refundBuyer ? 'CANCELLED' : 'RELEASED', resolvedAt: new Date() },
    });

    return this.getEscrow(escrowId);
  }

  async getEscrow(escrowId: string) {
    const escrow = await this.prisma.escrow.findUnique({
      where: { id: escrowId },
      include: { payees: true },
    });
    if (!escrow) throw new NotFoundException('Escrow not found');
    return escrow;
  }

  async myEscrows(userId: string) {
    return this.prisma.escrow.findMany({
      where: { OR: [{ buyerId: userId }, { payees: { some: { userId } } }] },
      include: { payees: true },
      orderBy: { createdAt: 'desc' },
    });
  }
}