import { Args, Mutation, Query, Resolver, Float } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { GqlAuthGuard } from '../auth/gql-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { WalletType, TransactionType } from './wallet.types';

@Resolver(() => WalletType)
export class WalletResolver {
  constructor(private walletService: WalletService) {}

  @Query(() => WalletType)
  @UseGuards(GqlAuthGuard)
  async myWallet(@CurrentUser() user: any) {
    return this.walletService.getWallet(user.id);
  }

  @Query(() => [TransactionType])
  @UseGuards(GqlAuthGuard)
  async myTransactions(@CurrentUser() user: any) {
    return this.walletService.getTransactions(user.id);
  }

  @Mutation(() => WalletType)
  @UseGuards(GqlAuthGuard)
  async fundWallet(
    @CurrentUser() user: any,
    @Args('amount', { type: () => Float }) amount: number,
    @Args('description', { nullable: true }) description?: string,
  ) {
    return this.walletService.fundWallet(user.id, amount, description);
  }

  @Mutation(() => WalletType)
  @UseGuards(GqlAuthGuard)
  async redeemVoucher(
    @CurrentUser() user: any,
    @Args('amount', { type: () => Float }) amount: number,
    @Args('referenceId', { nullable: true }) referenceId?: string,
  ) {
    return this.walletService.redeemVoucher(user.id, amount, referenceId);
  }
}