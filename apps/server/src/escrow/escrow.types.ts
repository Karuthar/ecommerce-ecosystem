import { ObjectType, Field, ID, Float } from '@nestjs/graphql';

@ObjectType()
export class EscrowPayeeType {
  @Field(() => ID)
  id: string;

  @Field()
  userId: string;

  @Field(() => Float)
  amount: number;

  @Field()
  role: string;

  @Field()
  released: boolean;

  @Field({ nullable: true })
  releasedAt?: Date;
}

@ObjectType()
export class EscrowType {
  @Field(() => ID)
  id: string;

  @Field()
  orderId: string;

  @Field()
  buyerId: string;

  @Field()
  status: string;

  @Field()
  orderCategory: string;

  @Field(() => Float)
  goodsAmount: number;

  @Field(() => Float)
  deliveryFee: number;

  @Field(() => Float)
  platformFee: number;

  @Field(() => Float)
  platformShare: number;

  @Field(() => Float)
  riderBonus: number;

  @Field(() => Float)
  riderStakeRetain: number;

  @Field(() => Float)
  lossReserve: number;

  @Field(() => Float)
  buyerLoyalty: number;

  @Field(() => Float)
  riderPayoutBase: number;

  @Field(() => Float)
  totalAmount: number;

  @Field()
  currency: string;

  @Field({ nullable: true })
  invoiceIssuedAt?: Date;

  @Field({ nullable: true })
  invoiceAcknowledgedAt?: Date;

  @Field({ nullable: true })
  sellerReleasedAt?: Date;

  @Field({ nullable: true })
  riderReleasedAt?: Date;

  @Field({ nullable: true })
  releasedAt?: Date;

  @Field({ nullable: true })
  disputedAt?: Date;

  @Field({ nullable: true })
  resolvedAt?: Date;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;

  @Field(() => [EscrowPayeeType])
  payees: EscrowPayeeType[];
}