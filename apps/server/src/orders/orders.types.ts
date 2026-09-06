import { ObjectType, Field, ID, Float, Int } from '@nestjs/graphql';

@ObjectType()
export class OrderItemType {
  @Field(() => ID)
  id: string;

  @Field()
  productId: string;

  @Field()
  productName: string;

  @Field(() => Int)
  quantity: number;

  @Field(() => Float)
  price: number;

  @Field(() => Float)
  total: number;
}

@ObjectType()
export class OrderType {
  @Field(() => ID)
  id: string;

  @Field()
  orderNumber: string;

  @Field()
  status: string;

  @Field(() => Float)
  totalAmount: number;

  @Field()
  currency: string;

  @Field({ nullable: true })
  notes?: string;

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
}