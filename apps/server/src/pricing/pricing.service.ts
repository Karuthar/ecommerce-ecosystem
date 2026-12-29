import { Injectable, BadRequestException } from '@nestjs/common';
import { ServiceCategory } from '../generated/prisma/enums';

export const PLATFORM_FEE_RATE = 0.0125;
export const PLATFORM_FEE_MIN = 50;
export const PLATFORM_SHARE_RATE = 0.60;
export const RIDER_BONUS_PAID_RATE = 0.10;
export const RIDER_STAKE_RETAIN_RATE = 0.10;
export const LOSS_RESERVE_RATE = 0.20;

export const DELIVERY_BASE_FEE = 100;
export const DELIVERY_PER_KM = 35;
export const PEAK_MULTIPLIER = 1.25;

export const FAST_ERRAND_GOODS_CAP = 900;
export const FAST_ERRAND_DISTANCE_INCLUDED_KM = 1;

export const FAST_ERRAND_RIDER = 65;
export const FAST_ERRAND_STAKE = 10;
export const FAST_ERRAND_PLATFORM = 8;
export const FAST_ERRAND_RESERVE = 10;
export const FAST_ERRAND_LOYALTY = 7;

export const SHOPPING_BASE_RIDER = 73;
export const SHOPPING_BASE_STAKE = 10;
export const SHOPPING_BASE_RESERVE = 10;
export const SHOPPING_BASE_LOYALTY = 7;

export interface FastErrandSplit {
  goodsAmount: number;
  deliveryFee: number;
  distanceKm: number;
  extraKmFee: number;
  riderPayout: number;
  riderStake: number;
  platformShare: number;
  lossReserve: number;
  buyerLoyalty: number;
  totalAmount: number;
}

export interface ShoppingSplit {
  goodsAmount: number;
  deliveryFee: number;
  distanceKm: number;
  isPeak: boolean;
  baseFee: number;
  extraKmFee: number;
  riderPayoutBase: number;
  riderStakeBase: number;
  lossReserveBase: number;
  buyerLoyaltyBase: number;
  platformFee: number;
  platformShare: number;
  riderBonus: number;
  riderStakeRetain: number;
  lossReserveFee: number;
  totalAmount: number;
}

export interface ErrandQuote {
  orderCategory: ServiceCategory;
  goodsAmount: number;
  deliveryFee: number;
  platformFee: number;
  totalAmount: number;
  distanceKm: number;
  isPeak: boolean;
  buyerLoyalty: number;
  riderPayout: number;
  riderStake: number;
  estimatedDeliveryMinutes: number;
}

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

  chooseCategory(goodsAmount: number, distanceKm: number): ServiceCategory {
    if (goodsAmount <= FAST_ERRAND_GOODS_CAP && distanceKm <= FAST_ERRAND_DISTANCE_INCLUDED_KM) {
      return 'FAST_ERRAND';
    }
    return 'SHOPPING';
  }

  quoteFastErrand(goodsAmount: number, distanceKm: number): FastErrandSplit {
    if (goodsAmount > FAST_ERRAND_GOODS_CAP) {
      throw new BadRequestException(`Fast errand goods must be ≤ KSh ${FAST_ERRAND_GOODS_CAP}`);
    }
    const extraKm = Math.max(0, distanceKm - FAST_ERRAND_DISTANCE_INCLUDED_KM);
    const extraKmFee = this.round2(DELIVERY_PER_KM * extraKm);
    const deliveryFee = this.round2(
      FAST_ERRAND_RIDER + FAST_ERRAND_STAKE + FAST_ERRAND_PLATFORM + FAST_ERRAND_RESERVE + FAST_ERRAND_LOYALTY + extraKmFee,
    );
    const totalAmount = this.round2(goodsAmount + deliveryFee);

    return {
      goodsAmount,
      deliveryFee,
      distanceKm,
      extraKmFee,
      riderPayout: this.round2(FAST_ERRAND_RIDER + extraKmFee),
      riderStake: FAST_ERRAND_STAKE,
      platformShare: FAST_ERRAND_PLATFORM,
      lossReserve: FAST_ERRAND_RESERVE,
      buyerLoyalty: FAST_ERRAND_LOYALTY,
      totalAmount,
    };
  }

  quoteShopping(goodsAmount: number, distanceKm: number, isPeak: boolean = false): ShoppingSplit {
    const deliveryFee = this.calculateDeliveryFee(distanceKm, isPeak);
    const baseWithPeak = this.round2(DELIVERY_BASE_FEE * (isPeak ? PEAK_MULTIPLIER : 1));
    const extraKmFee = this.round2(deliveryFee - baseWithPeak);
    const fees = this.calculatePlatformFee(goodsAmount, deliveryFee);
    const totalAmount = this.round2(goodsAmount + deliveryFee + fees.platformFee);

    const baseRider = this.round2(SHOPPING_BASE_RIDER * (isPeak ? PEAK_MULTIPLIER : 1));
    const baseStake = this.round2(SHOPPING_BASE_STAKE * (isPeak ? PEAK_MULTIPLIER : 1));
    const baseReserve = this.round2(SHOPPING_BASE_RESERVE * (isPeak ? PEAK_MULTIPLIER : 1));
    const baseLoyalty = this.round2(SHOPPING_BASE_LOYALTY * (isPeak ? PEAK_MULTIPLIER : 1));

    return {
      goodsAmount,
      deliveryFee,
      distanceKm,
      isPeak,
      baseFee: baseWithPeak,
      extraKmFee,
      riderPayoutBase: baseRider,
      riderStakeBase: baseStake,
      lossReserveBase: baseReserve,
      buyerLoyaltyBase: baseLoyalty,
      platformFee: fees.platformFee,
      platformShare: fees.platformShare,
      riderBonus: fees.riderBonusPaid,
      riderStakeRetain: fees.riderStakeRetain,
      lossReserveFee: fees.lossReserve,
      totalAmount,
    };
  }

  quoteOrder(goodsAmount: number, distanceKm: number, isPeak: boolean = false) {
    const s = this.quoteShopping(goodsAmount, distanceKm, isPeak);
    return {
      goodsAmount: s.goodsAmount,
      deliveryFee: s.deliveryFee,
      distanceKm: s.distanceKm,
      isPeak: s.isPeak,
      platformFee: s.platformFee,
      platformShare: s.platformShare,
      riderBonusPaid: s.riderBonus,
      riderStakeRetain: s.riderStakeRetain,
      lossReserve: s.lossReserveFee + s.lossReserveBase,
      buyerLoyalty: s.buyerLoyaltyBase,
      totalAmount: s.totalAmount,
    };
  }

  /**
   * Errand quote (returns breakdown without creating an order).
   * Estimated delivery time: 10 min/km + 15 min shopping + 5 min handoff.
   */
  quoteErrand(goodsAmount: number, distanceKm: number, isPeak: boolean = false): ErrandQuote {
    const category = this.chooseCategory(goodsAmount, distanceKm);
    let deliveryFee: number;
    let platformFee: number;
    let totalAmount: number;
    let buyerLoyalty: number;
    let riderPayout: number;
    let riderStake: number;

    if (category === 'FAST_ERRAND') {
      const q = this.quoteFastErrand(goodsAmount, distanceKm);
      deliveryFee = q.deliveryFee;
      platformFee = q.platformShare + q.lossReserve + q.buyerLoyalty;
      totalAmount = q.totalAmount;
      buyerLoyalty = q.buyerLoyalty;
      riderPayout = q.riderPayout;
      riderStake = q.riderStake;
    } else {
      const q = this.quoteShopping(goodsAmount, distanceKm, isPeak);
      deliveryFee = q.deliveryFee;
      platformFee = q.platformFee;
      totalAmount = q.totalAmount;
      buyerLoyalty = q.buyerLoyaltyBase;
      riderPayout = q.riderPayoutBase;
      riderStake = q.riderStakeBase + q.riderStakeRetain;
    }

    const estimatedDeliveryMinutes = Math.max(20, Math.round(distanceKm * 10) + 15 + 5);

    return {
      orderCategory: category,
      goodsAmount,
      deliveryFee,
      platformFee,
      totalAmount,
      distanceKm,
      isPeak,
      buyerLoyalty,
      riderPayout,
      riderStake,
      estimatedDeliveryMinutes,
    };
  }
}