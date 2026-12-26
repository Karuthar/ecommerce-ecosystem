import { Args, Mutation, Query, Resolver, Float } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { EscrowService } from './escrow.service';
import { GqlAuthGuard } from '../auth/gql-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { EscrowType } from './escrow.types';

@Resolver(() => EscrowType)
export class EscrowResolver {
  constructor(private escrowService: EscrowService) {}

  @Query(() => [EscrowType])
  @UseGuards(GqlAuthGuard)
  async myEscrows(@CurrentUser() user: any) {
    return this.escrowService.myEscrows(user.id);
  }

  @Query(() => EscrowType)
  @UseGuards(GqlAuthGuard)
  async escrow(@Args('id') id: string) {
    return this.escrowService.getEscrow(id);
  }

  @Mutation(() => EscrowType)
  @UseGuards(GqlAuthGuard)
  async createMarketplaceEscrow(@CurrentUser() user: any, @Args('orderId') orderId: string) {
    return this.escrowService.createMarketplaceEscrow(user.id, orderId);
  }

  @Mutation(() => EscrowType)
  @UseGuards(GqlAuthGuard)
  async createErrandEscrow(@CurrentUser() user: any, @Args('orderId') orderId: string) {
    return this.escrowService.createErrandEscrow(user.id, orderId);
  }

  @Mutation(() => EscrowType)
  @UseGuards(GqlAuthGuard)
  async issueInvoice(
    @CurrentUser() user: any,
    @Args('escrowId') escrowId: string,
    @Args('goodsAmount', { type: () => Float }) goodsAmount: number,
    @Args('deliveryFee', { type: () => Float, nullable: true }) deliveryFee?: number,
  ) {
    return this.escrowService.issueInvoice(user.id, escrowId, goodsAmount, deliveryFee);
  }

  @Mutation(() => EscrowType)
  @UseGuards(GqlAuthGuard)
  async acknowledgeInvoice(@CurrentUser() user: any, @Args('escrowId') escrowId: string) {
    return this.escrowService.acknowledgeInvoice(user.id, escrowId);
  }

  @Mutation(() => EscrowType)
  @UseGuards(GqlAuthGuard)
  async releaseSellerAndPlatform(@CurrentUser() user: any, @Args('escrowId') escrowId: string) {
    return this.escrowService.releaseSellerAndPlatform(user.id, escrowId);
  }

  @Mutation(() => EscrowType)
  @UseGuards(GqlAuthGuard)
  async confirmDelivery(@CurrentUser() user: any, @Args('escrowId') escrowId: string) {
    return this.escrowService.confirmDelivery(user.id, escrowId);
  }

  @Mutation(() => EscrowType)
  @UseGuards(GqlAuthGuard)
  async releaseEscrow(@CurrentUser() user: any, @Args('escrowId') escrowId: string) {
    return this.escrowService.releaseEscrow(user.id, escrowId);
  }

  @Mutation(() => EscrowType)
  @UseGuards(GqlAuthGuard)
  async disputeEscrow(
    @CurrentUser() user: any,
    @Args('escrowId') escrowId: string,
    @Args('reason') reason: string,
  ) {
    return this.escrowService.disputeEscrow(user.id, escrowId, reason);
  }

  @Mutation(() => EscrowType)
  @UseGuards(GqlAuthGuard)
  async resolveEscrow(
    @Args('escrowId') escrowId: string,
    @Args('refundBuyer') refundBuyer: boolean,
  ) {
    return this.escrowService.resolveEscrow(escrowId, refundBuyer);
  }
}