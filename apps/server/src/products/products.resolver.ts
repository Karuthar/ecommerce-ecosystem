import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { ProductsService } from './products.service';
import { GqlAuthGuard } from '../auth/gql-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { ProductType, CreateProductInput, UpdateProductInput } from './products.types';

@Resolver(() => ProductType)
export class ProductsResolver {
  constructor(private productsService: ProductsService) {}

  @Query(() => [ProductType])
  async products(
    @Args('category', { nullable: true }) category?: string,
    @Args('search', { nullable: true }) search?: string,
  ) {
    return this.productsService.findAll({ category, search });
  }

  @Query(() => [ProductType])
  @UseGuards(GqlAuthGuard)
  async myProducts(@CurrentUser() user: any) {
    return this.productsService.myProducts(user.id);
  }

  @Query(() => ProductType)
  async product(@Args('id') id: string) {
    return this.productsService.findOne(id);
  }

  @Mutation(() => ProductType)
  @UseGuards(GqlAuthGuard)
  async createProduct(@CurrentUser() user: any, @Args('input') input: CreateProductInput) {
    return this.productsService.create(user.id, input);
  }

  @Mutation(() => ProductType)
  @UseGuards(GqlAuthGuard)
  async updateProduct(
    @CurrentUser() user: any,
    @Args('id') id: string,
    @Args('input') input: UpdateProductInput,
  ) {
    return this.productsService.update(id, user.id, input);
  }

  @Mutation(() => ProductType)
  @UseGuards(GqlAuthGuard)
  async deleteProduct(@CurrentUser() user: any, @Args('id') id: string) {
    return this.productsService.remove(id, user.id);
  }
}