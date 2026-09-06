import { ObjectType, Field, ID, Float, Int, InputType } from '@nestjs/graphql';

@ObjectType()
export class ProductType {
  @Field(() => ID)
  id: string;

  @Field()
  name: string;

  @Field({ nullable: true })
  description?: string;

  @Field(() => Float)
  price: number;

  @Field()
  currency: string;

  @Field()
  category: string;

  @Field({ nullable: true })
  subCategory?: string;

  @Field(() => Int)
  quantity: number;

  @Field(() => [String])
  imageUrls: string[];

  @Field()
  isActive: boolean;

  @Field()
  isDigital: boolean;

  @Field()
  sellerId: string;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}

@InputType()
export class CreateProductInput {
  @Field()
  name: string;

  @Field({ nullable: true })
  description?: string;

  @Field(() => Float)
  price: number;

  @Field()
  category: string;

  @Field({ nullable: true })
  subCategory?: string;

  @Field(() => Int)
  quantity: number;

  @Field(() => [String])
  imageUrls: string[];
}

@InputType()
export class UpdateProductInput {
  @Field({ nullable: true })
  name?: string;

  @Field({ nullable: true })
  description?: string;

  @Field(() => Float, { nullable: true })
  price?: number;

  @Field({ nullable: true })
  category?: string;

  @Field(() => Int, { nullable: true })
  quantity?: number;

  @Field(() => [String], { nullable: true })
  imageUrls?: string[];

  @Field({ nullable: true })
  isActive?: boolean;
}