import { ObjectType, Field, ID, Float } from '@nestjs/graphql';

@ObjectType()
export class OrderItemType {
  @Field(() => ID)
  id: string;

  @Field({ nullable: true })
  productId?: string;

  @Field()
  productName: string;

  @Field()
  quantity: number;

  @Field(() => Float)
  price: number;

  @Field(() => Float)
  total: number;

  @Field()
  isErrand: boolean;

  @Field({ nullable: true })
  errandNotes?: string;
}

@ObjectType()
export class OrderEscrowSummaryType {
  @Field(() => ID)
  id: string;

  @Field()
  status: string;

  @Field(() => Float)
  totalAmount: number;

  @Field(() => Float, { nullable: true })
  buyerLoyalty?: number;

  @Field(() => Float, { nullable: true })
  riderPayoutBase?: number;
}

@ObjectType()
export class OrderDeliverySummaryType {
  @Field(() => ID)
  id: string;

  @Field()
  status: string;

  @Field({ nullable: true })
  riderId?: string;
}

@ObjectType()
export class OrderType {
  @Field(() => ID)
  id: string;

  @Field()
  orderNumber: string;

  @Field()
  userId: string;

  @Field()
  status: string;

  @Field()
  orderCategory: string;

  @Field()
  orderType: string;

  @Field({ nullable: true })
  errandType?: string;

  @Field(() => Float)
  totalAmount: number;

  @Field(() => Float)
  goodsAmount: number;

  @Field(() => Float)
  deliveryFee: number;

  @Field(() => Float)
  distanceKm: number;

  @Field()
  isPeak: boolean;

  @Field(() => Float)
  platformFee: number;

  @Field()
  currency: string;

  @Field({ nullable: true })
  notes?: string;

  @Field({ nullable: true })
  pickupAddress?: string;

  @Field({ nullable: true })
  destinationAddress?: string;

  @Field()
  isPaid: boolean;

  @Field()
  isDelivered: boolean;

  @Field({ nullable: true })
  deliveredAt?: Date;

  @Field({ nullable: true })
  completedAt?: Date;

  @Field({ nullable: true })
  cancelledAt?: Date;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;

  @Field(() => [OrderItemType])
  items: OrderItemType[];

  @Field(() => OrderEscrowSummaryType, { nullable: true })
  escrow?: OrderEscrowSummaryType;

  @Field(() => OrderDeliverySummaryType, { nullable: true })
  delivery?: OrderDeliverySummaryType;
}