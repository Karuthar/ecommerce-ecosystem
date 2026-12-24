import { ObjectType, Field, ID, Float, Int } from '@nestjs/graphql';

@ObjectType()
export class AdminUserType {
  @Field(() => ID)
  id: string;

  @Field()
  email: string;

  @Field()
  username: string;

  @Field()
  role: string;

  @Field()
  isActive: boolean;

  @Field()
  isKYCVerified: boolean;

  @Field()
  createdAt: Date;
}

@ObjectType()
export class PlatformStatsType {
  @Field(() => Int)
  totalUsers: number;

  @Field(() => Int)
  totalSellers: number;

  @Field(() => Int)
  totalRiders: number;

  @Field(() => Int)
  totalOrders: number;

  @Field(() => Int)
  completedOrders: number;

  @Field(() => Int)
  totalEscrows: number;

  @Field(() => Int)
  disputedEscrows: number;

  @Field(() => Float)
  totalPlatformFeesCollected: number;

  @Field(() => Float)
  totalEscrowVolume: number;

  @Field(() => Float)
  lossReserveBalance: number;
}

@ObjectType()
export class DisputedEscrowType {
  @Field(() => ID)
  id: string;

  @Field()
  orderId: string;

  @Field()
  buyerId: string;

  @Field(() => Float)
  totalAmount: number;

  @Field()
  status: string;

  @Field({ nullable: true })
  disputedAt?: Date;

  @Field({ nullable: true })
  resolvedAt?: Date;
}