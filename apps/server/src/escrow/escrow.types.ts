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

  @Field(() => Float)
  goodsAmount: number;

  @Field(() => Float)
  deliveryFee: number;

  @Field(() => Float)
  platformFee: number;

  @Field(() => Float)
  totalAmount: number;

  @Field()
  currency: string;

  @Field({ nullable: true })
  invoiceIssuedAt?: Date;

  @Field({ nullable: true })
  invoiceAcknowledgedAt?: Date;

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