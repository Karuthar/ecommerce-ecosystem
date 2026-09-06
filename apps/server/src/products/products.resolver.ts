import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { ProductsService } from './products.service';
import { GqlAuthGuard } from '../auth/gql-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { ProductType, CreateProductInput, UpdateProductInput } from './products.types';

@Resolver(() => ProductType)
export class ProductsResolver {
  constructor(private productsService: ProductsService) {}

  // Public: List all products
  @Query(() => [ProductType])
  async products(
    @Args('category', { nullable: true }) category?: string,
    @Args('search', { nullable: true }) search?: string,
  ) {
    return this.productsService.findAll({ category, search });
  }

  // Public: Get single product
  @Query(() => ProductType)
  async product(@Args('id') id: string) {
    return this.productsService.findOne(id);
  }

  // Protected: Get my products (as seller)
  @Query(() => [ProductType])
  @UseGuards(GqlAuthGuard)
  async myProducts(@CurrentUser() user: any) {
    return this.productsService.findBySeller(user.id);
  }

  // Protected: Create product
  @Mutation(() => ProductType)
  @UseGuards(GqlAuthGuard)
  async createProduct(
    @CurrentUser() user: any,
    @Args('input') input: CreateProductInput,
  ) {
    return this.productsService.create(user.id, input);
  }

  // Protected: Update product
  @Mutation(() => ProductType)
  @UseGuards(GqlAuthGuard)
  async updateProduct(
    @CurrentUser() user: any,
    @Args('id') id: string,
    @Args('input') input: UpdateProductInput,
  ) {
    return this.productsService.update(id, user.id, input);
  }

  // Protected: Delete product
  @Mutation(() => ProductType)
  @UseGuards(GqlAuthGuard)
  async deleteProduct(
    @CurrentUser() user: any,
    @Args('id') id: string,
  ) {
    return this.productsService.remove(id, user.id);
  }
}