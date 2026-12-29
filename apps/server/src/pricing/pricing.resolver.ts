import { Args, Query, Resolver, Float } from '@nestjs/graphql';
import { PricingService } from './pricing.service';
import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class ErrandQuoteType {
  @Field()
  orderCategory: string;

  @Field(() => Float)
  goodsAmount: number;

  @Field(() => Float)
  deliveryFee: number;

  @Field(() => Float)
  platformFee: number;

  @Field(() => Float)
  totalAmount: number;

  @Field(() => Float)
  distanceKm: number;

  @Field()
  isPeak: boolean;

  @Field(() => Float)
  buyerLoyalty: number;

  @Field(() => Float)
  riderPayout: number;

  @Field(() => Float)
  riderStake: number;

  @Field(() => Int)
  estimatedDeliveryMinutes: number;
}

@Resolver()
export class PricingResolver {
  constructor(private pricing: PricingService) {}

  @Query(() => ErrandQuoteType)
  quoteErrand(
    @Args('goodsAmount', { type: () => Float }) goodsAmount: number,
    @Args('distanceKm', { type: () => Float, defaultValue: 0 }) distanceKm: number,
    @Args('isPeak', { defaultValue: false }) isPeak: boolean,
  ) {
    return this.pricing.quoteErrand(goodsAmount, distanceKm, isPeak);
  }
}