import { Args, Mutation, Query, Resolver, Float } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AdminService } from './admin.service';
import { GqlAuthGuard } from '../auth/gql-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AdminUserType, PlatformStatsType, DisputedEscrowType } from './admin.types';
import { EscrowType } from '../escrow/escrow.types';
import { ObjectType, Field } from '@nestjs/graphql';

@ObjectType()
export class TheftAbsorptionType {
  @Field(() => Float)
  amountLost: number;

  @Field(() => Float)
  riderSlashed: number;

  @Field(() => Float)
  reserveCovered: number;
}

@Resolver()
export class AdminResolver {
  constructor(private adminService: AdminService) {}

  @Query(() => [AdminUserType])
  @UseGuards(GqlAuthGuard)
  async allUsers(@CurrentUser() user: any) {
    return this.adminService.allUsers(user.id);
  }

  @Query(() => PlatformStatsType)
  @UseGuards(GqlAuthGuard)
  async platformStats(@CurrentUser() user: any) {
    return this.adminService.stats(user.id);
  }

  @Query(() => [DisputedEscrowType])
  @UseGuards(GqlAuthGuard)
  async disputedEscrows(@CurrentUser() user: any) {
    return this.adminService.disputedEscrows(user.id);
  }

  @Mutation(() => EscrowType)
  @UseGuards(GqlAuthGuard)
  async resolveDispute(
    @CurrentUser() user: any,
    @Args('escrowId') escrowId: string,
    @Args('refundBuyer') refundBuyer: boolean,
  ) {
    return this.adminService.resolveDispute(user.id, escrowId, refundBuyer);
  }

  @Mutation(() => TheftAbsorptionType)
  @UseGuards(GqlAuthGuard)
  async reportTheft(
    @CurrentUser() user: any,
    @Args('orderId') orderId: string,
    @Args('deliveryId') deliveryId: string,
    @Args('riderId') riderId: string,
    @Args('amountLost', { type: () => Float }) amountLost: number,
    @Args('description') description: string,
  ) {
    return this.adminService.reportTheft(user.id, orderId, deliveryId, riderId, amountLost, description);
  }
}