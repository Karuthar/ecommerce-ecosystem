import { Injectable } from '@nestjs/common';

export const PLATFORM_FEE_RATE = 0.0125;
export const PLATFORM_FEE_MIN = 50;
export const PLATFORM_SHARE_RATE = 0.60;
export const RIDER_BONUS_PAID_RATE = 0.10;
export const RIDER_STAKE_RETAIN_RATE = 0.10;
export const LOSS_RESERVE_RATE = 0.20;

export const DELIVERY_BASE_FEE = 100;
export const DELIVERY_PER_KM = 35;
export const PEAK_MULTIPLIER = 1.25;

@Injectable()
export class PricingService {
  private round2(n: number): number {
    return Math.round(n * 100) / 100;
  }

  calculatePlatformFee(goodsAmount: number, deliveryFee: number) {
    const base = goodsAmount + deliveryFee;
    const raw = this.round2(base * PLATFORM_FEE_RATE);
    const platformFee = Math.max(PLATFORM_FEE_MIN, raw);

    return {
      platformFee,
      platformShare: this.round2(platformFee * PLATFORM_SHARE_RATE),
      riderBonusPaid: this.round2(platformFee * RIDER_BONUS_PAID_RATE),
      riderStakeRetain: this.round2(platformFee * RIDER_STAKE_RETAIN_RATE),
      lossReserve: this.round2(platformFee * LOSS_RESERVE_RATE),
    };
  }

  calculateDeliveryFee(distanceKm: number, isPeak: boolean = false) {
    const base = DELIVERY_BASE_FEE + DELIVERY_PER_KM * distanceKm;
    const withPeak = isPeak ? base * PEAK_MULTIPLIER : base;
    return this.round2(withPeak);
  }

  quoteOrder(goodsAmount: number, distanceKm: number, isPeak: boolean = false) {
    const deliveryFee = this.calculateDeliveryFee(distanceKm, isPeak);
    const fees = this.calculatePlatformFee(goodsAmount, deliveryFee);
    const total = this.round2(goodsAmount + deliveryFee + fees.platformFee);
    return {
      goodsAmount,
      deliveryFee,
      distanceKm,
      isPeak,
      ...fees,
      totalAmount: total,
    };
  }
}