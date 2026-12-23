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
  ) {
    const address = shippingAddress ? JSON.parse(shippingAddress) : null;
    return this.ordersService.checkout(user.id, address, notes);
  }

  @Mutation(() => OrderType)
  @UseGuards(GqlAuthGuard)
  async createErrandOrder(
    @CurrentUser() user: any,
    @Args('errandDescription') errandDescription: string,
    @Args('estimatedGoodsAmount', { type: () => Float }) estimatedGoodsAmount: number,
    @Args('deliveryFee', { type: () => Float }) deliveryFee: number,
    @Args('shippingAddress', { nullable: true }) shippingAddress?: string,
    @Args('notes', { nullable: true }) notes?: string,
  ) {
    const address = shippingAddress ? JSON.parse(shippingAddress) : null;
    return this.ordersService.createErrandOrder(
      user.id,
      errandDescription,
      estimatedGoodsAmount,
      deliveryFee,
      address,
      notes,
    );
  }

  @Query(() => [OrderType])
  @UseGuards(GqlAuthGuard)
  async myOrders(@CurrentUser() user: any) {
    return this.ordersService.myOrders(user.id);
  }

  @Query(() => OrderType)
  @UseGuards(GqlAuthGuard)
  async order(
    @CurrentUser() user: any,
    @Args('id') id: string,
  ) {
    return this.ordersService.findOne(id, user.id);
  }

  @Mutation(() => OrderType)
  @UseGuards(GqlAuthGuard)
  async cancelOrder(
    @CurrentUser() user: any,
    @Args('id') id: string,
  ) {
    return this.ordersService.cancelOrder(id, user.id);
  }
}