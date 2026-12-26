import { ObjectType, Field, ID, Float } from '@nestjs/graphql';

@ObjectType()
export class WalletType {
  @Field(() => ID)
  id: string;

  @Field(() => Float)
  balance: number;

  @Field(() => Float)
  loyaltyBalance: number;

  @Field(() => Float)
  buyerStakeBalance: number;

  @Field(() => Float)
  voucherBalance: number;

  @Field()
  currency: string;

  @Field()
  isActive: boolean;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}

@ObjectType()
export class TransactionType {
  @Field(() => ID)
  id: string;

  @Field()
  type: string;

  @Field(() => Float)
  amount: number;

  @Field()
  description: string;

  @Field({ nullable: true })
  referenceId?: string;

  @Field()
  status: string;

  @Field()
  createdAt: Date;
}