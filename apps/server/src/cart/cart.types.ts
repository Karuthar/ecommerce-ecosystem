import { ObjectType, Field, ID, Float, Int } from '@nestjs/graphql';

@ObjectType()
export class CartItemType {
  @Field(() => ID)
  id: string;

  @Field()
  productId: string;

  @Field()
  productName: string;

  @Field({ nullable: true })
  productImage?: string;

  @Field(() => Float)
  price: number;

  @Field()
  currency: string;

  @Field(() => Int)
  quantity: number;

  @Field(() => Float)
  total: number;

  @Field(() => Int)
  availableStock: number;
}

@ObjectType()
export class CartType {
  @Field(() => ID)
  id: string;

  @Field(() => [CartItemType])
  items: CartItemType[];

  @Field(() => Int)
  totalItems: number;

  @Field(() => Float)
  totalAmount: number;

  @Field()
  currency: string;
}