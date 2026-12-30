import { Args, Mutation, Query, Resolver, Float } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { GqlAuthGuard } from '../auth/gql-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { OrderType } from './orders.types';

@Resolver(() => OrderType)
export class OrdersResolver {
  constructor(private ordersService: OrdersService) {}

  @Mutation(() => OrderType)
  @UseGuards(GqlAuthGuard)
  async checkout(
    @CurrentUser() user: any,
    @Args('shippingAddress', { nullable: true }) shippingAddress?: string,
    @Args('notes', { nullable: true }) notes?: string,
    @Args('distanceKm', { type: () => Float, nullable: true, defaultValue: 0 }) distanceKm?: number,
    @Args('isPeak', { nullable: true, defaultValue: false }) isPeak?: boolean,
  ) {
    const address = shippingAddress ? JSON.parse(shippingAddress) : null;
    return this.ordersService.checkout(user.id, address, notes, distanceKm ?? 0, isPeak ?? false);
  }

  @Mutation(() => OrderType)
  @UseGuards(GqlAuthGuard)
  async createErrandOrder(
    @CurrentUser() user: any,
    @Args('errandDescription') errandDescription: string,
    @Args('estimatedGoodsAmount', { type: () => Float }) estimatedGoodsAmount: number,
    @Args('distanceKm', { type: () => Float, nullable: true, defaultValue: 0 }) distanceKm?: number,
    @Args('isPeak', { nullable: true, defaultValue: false }) isPeak?: boolean,
    @Args('shippingAddress', { nullable: true }) shippingAddress?: string,
    @Args('notes', { nullable: true }) notes?: string,
    @Args('errandType', { nullable: true, defaultValue: 'SHOPPING' }) errandType?: string,
    @Args('pickupAddress', { nullable: true }) pickupAddress?: string,
    @Args('destinationAddress', { nullable: true }) destinationAddress?: string,
  ) {
    const address = shippingAddress ? JSON.parse(shippingAddress) : null;
    return this.ordersService.createErrandOrder(
      user.id,
      errandDescription,
      estimatedGoodsAmount,
      distanceKm ?? 0,
      isPeak ?? false,
      address,
      notes,
      errandType || 'SHOPPING',
      pickupAddress,
      destinationAddress,
    );
  }

  @Query(() => [OrderType])
  @UseGuards(GqlAuthGuard)
  async myOrders(@CurrentUser() user: any) {
    return this.ordersService.myOrders(user.id);
  }

  @Query(() => OrderType)
  @UseGuards(GqlAuthGuard)
  async order(@CurrentUser() user: any, @Args('id') id: string) {
    return this.ordersService.findOne(id, user.id);
  }

  @Mutation(() => OrderType)
  @UseGuards(GqlAuthGuard)
  async cancelOrder(@CurrentUser() user: any, @Args('id') id: string) {
    return this.ordersService.cancelOrder(id, user.id);
  }

  @Query(() => [OrderType])
  @UseGuards(GqlAuthGuard)
  async myProductOrders(@CurrentUser() user: any) {
    return this.ordersService.myProductOrders(user.id);
  }
}