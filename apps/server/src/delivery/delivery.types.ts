import { ObjectType, Field, ID, Float, Int } from '@nestjs/graphql';

@ObjectType()
export class RiderProfileType {
  @Field(() => ID)
  id: string;

  @Field()
  userId: string;

  @Field()
  tier: string;

  @Field()
  vehicleType: string;

  @Field(() => [String])
  capabilities: string[];

  @Field()
  isAvailable: boolean;

  @Field({ nullable: true })
  currentLat?: number;

  @Field({ nullable: true })
  currentLng?: number;

  @Field()
  rating: number;

  @Field(() => Int)
  totalDeliveries: number;

  @Field(() => Int)
  heldOrderCount: number;

  @Field(() => Float)
  heldEarnings: number;

  @Field(() => Float)
  stakeBalance: number;

  @Field()
  isBanned: boolean;
}

@ObjectType()
export class DeliveryOrderSummaryType {
  @Field(() => ID)
  id: string;

  @Field()
  orderNumber: string;

  @Field()
  orderCategory: string;

  @Field(() => Float)
  goodsAmount: number;

  @Field(() => Float)
  deliveryFee: number;

  @Field(() => Float)
  distanceKm: number;

  @Field({ nullable: true })
  description?: string;
}

@ObjectType()
export class DeliveryType {
  @Field(() => ID)
  id: string;

  @Field()
  orderId: string;

  @Field({ nullable: true })
  riderId?: string;

  @Field()
  status: string;

  @Field({ nullable: true })
  pickupLat?: number;

  @Field({ nullable: true })
  pickupLng?: number;

  @Field({ nullable: true })
  dropLat?: number;

  @Field({ nullable: true })
  dropLng?: number;

  @Field({ nullable: true })
  acceptedAt?: Date;

  @Field({ nullable: true })
  pickedUpAt?: Date;

  @Field({ nullable: true })
  deliveredAt?: Date;

  @Field({ nullable: true })
  receiptUrl?: string;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;

  @Field(() => DeliveryOrderSummaryType, { nullable: true })
  order?: DeliveryOrderSummaryType;
}