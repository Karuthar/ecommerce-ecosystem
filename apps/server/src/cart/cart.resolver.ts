import { Args, Mutation, Query, Resolver, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { CartService } from './cart.service';
import { GqlAuthGuard } from '../auth/gql-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { CartType } from './cart.types';

@Resolver(() => CartType)
export class CartResolver {
  constructor(private cartService: CartService) {}

  @Query(() => CartType)
  @UseGuards(GqlAuthGuard)
  async myCart(@CurrentUser() user: any) {
    return this.cartService.getCart(user.id);
  }

  @Mutation(() => CartType)
  @UseGuards(GqlAuthGuard)
  async addToCart(
    @CurrentUser() user: any,
    @Args('productId') productId: string,
    @Args('quantity', { type: () => Int, defaultValue: 1 }) quantity: number,
  ) {
    return this.cartService.addToCart(user.id, productId, quantity);
  }

  @Mutation(() => CartType)
  @UseGuards(GqlAuthGuard)
  async updateCartItem(
    @CurrentUser() user: any,
    @Args('itemId') itemId: string,
    @Args('quantity', { type: () => Int }) quantity: number,
  ) {
    return this.cartService.updateQuantity(user.id, itemId, quantity);
  }

  @Mutation(() => CartType)
  @UseGuards(GqlAuthGuard)
  async removeFromCart(
    @CurrentUser() user: any,
    @Args('itemId') itemId: string,
  ) {
    return this.cartService.removeFromCart(user.id, itemId);
  }

  @Mutation(() => CartType)
  @UseGuards(GqlAuthGuard)
  async clearCart(@CurrentUser() user: any) {
    return this.cartService.clearCart(user.id);
  }
}