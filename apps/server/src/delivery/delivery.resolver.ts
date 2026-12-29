import { Args, Mutation, Query, Resolver, Float } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { DeliveryService } from './delivery.service';
import { GqlAuthGuard } from '../auth/gql-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { DeliveryType, RiderProfileType } from './delivery.types';

@Resolver(() => DeliveryType)
export class DeliveryResolver {
  constructor(private deliveryService: DeliveryService) {}

  @Query(() => RiderProfileType, { nullable: true })
  @UseGuards(GqlAuthGuard)
  async myRiderProfile(@CurrentUser() user: any) {
    return this.deliveryService.myRiderProfile(user.id);
  }

  @Mutation(() => RiderProfileType)
  @UseGuards(GqlAuthGuard)
  async registerRider(@CurrentUser() user: any, @Args('vehicleType', { nullable: true }) vehicleType?: string) {
    return this.deliveryService.registerRider(user.id, vehicleType);
  }

  @Mutation(() => RiderProfileType)
  @UseGuards(GqlAuthGuard)
  async updateRiderLocation(
    @CurrentUser() user: any,
    @Args('lat', { type: () => Float }) lat: number,
    @Args('lng', { type: () => Float }) lng: number,
    @Args('isAvailable', { nullable: true }) isAvailable?: boolean,
  ) {
    return this.deliveryService.updateRiderLocation(user.id, lat, lng, isAvailable);
  }

  @Query(() => [DeliveryType])
  @UseGuards(GqlAuthGuard)
  async availableDeliveries(@CurrentUser() user: any) {
    return this.deliveryService.availableDeliveries(user.id);
  }

  @Mutation(() => DeliveryType)
  @UseGuards(GqlAuthGuard)
  async claimDelivery(@CurrentUser() user: any, @Args('deliveryId') deliveryId: string) {
    return this.deliveryService.claimDelivery(user.id, deliveryId);
  }

  @Mutation(() => DeliveryType)
  @UseGuards(GqlAuthGuard)
  async acceptDelivery(@CurrentUser() user: any, @Args('deliveryId') deliveryId: string) {
    return this.deliveryService.acceptDelivery(user.id, deliveryId);
  }

  @Mutation(() => DeliveryType)
  @UseGuards(GqlAuthGuard)
  async markPickedUp(@CurrentUser() user: any, @Args('deliveryId') deliveryId: string) {
    return this.deliveryService.markPickedUp(user.id, deliveryId);
  }

  @Mutation(() => DeliveryType)
  @UseGuards(GqlAuthGuard)
  async markDelivered(
    @CurrentUser() user: any,
    @Args('deliveryId') deliveryId: string,
    @Args('receiptUrl', { nullable: true }) receiptUrl?: string,
  ) {
    return this.deliveryService.markDelivered(user.id, deliveryId, receiptUrl);
  }

  @Query(() => [DeliveryType])
  @UseGuards(GqlAuthGuard)
  async myDeliveries(@CurrentUser() user: any) {
    return this.deliveryService.myDeliveries(user.id);
  }

  @Mutation(() => RiderProfileType)
  @UseGuards(GqlAuthGuard)
  async upgradeRider(
    @CurrentUser() user: any,
    @Args('stakeAmount', { type: () => Float, defaultValue: 0 }) stakeAmount: number,
  ) {
    return this.deliveryService.upgradeRider(user.id, stakeAmount);
  }
}