// ---- Products ----
export const PRODUCTS_QUERY = `
  query Products {
    products {
      id
      name
      description
      price
      currency
      category
      quantity
      imageUrls
    }
  }
`;

// ---- Cart ----
export const MY_CART_QUERY = `
  query MyCart {
    myCart {
      id
      items {
        id
        productId
        productName
        productImage
        price
        currency
        quantity
        total
        availableStock
      }
      totalItems
      totalAmount
      currency
    }
  }
`;

export const ADD_TO_CART_MUTATION = `
  mutation AddToCart($productId: String!, $quantity: Int!) {
    addToCart(productId: $productId, quantity: $quantity) {
      id
      totalItems
      totalAmount
    }
  }
`;

export const UPDATE_CART_ITEM_MUTATION = `
  mutation UpdateCartItem($itemId: String!, $quantity: Int!) {
    updateCartItem(itemId: $itemId, quantity: $quantity) {
      id
      totalItems
      totalAmount
    }
  }
`;

export const REMOVE_FROM_CART_MUTATION = `
  mutation RemoveFromCart($itemId: String!) {
    removeFromCart(itemId: $itemId) {
      id
      totalItems
      totalAmount
    }
  }
`;

export const CLEAR_CART_MUTATION = `
  mutation ClearCart {
    clearCart {
      id
      totalItems
    }
  }
`;

// ---- Checkout ----
export const CHECKOUT_MUTATION = `
  mutation Checkout($shippingAddress: String, $notes: String, $distanceKm: Float, $isPeak: Boolean) {
    checkout(shippingAddress: $shippingAddress, notes: $notes, distanceKm: $distanceKm, isPeak: $isPeak) {
      id
      orderNumber
      orderCategory
      orderType
      totalAmount
      goodsAmount
      deliveryFee
      platformFee
      status
    }
  }
`;

// ---- Orders ----
export const MY_ORDERS_QUERY = `
  query MyOrders {
    myOrders {
      id
      orderNumber
      orderCategory
      orderType
      status
      totalAmount
      goodsAmount
      deliveryFee
      platformFee
      isPaid
      isDelivered
      createdAt
      items { id productName quantity price total }
      escrow { id status totalAmount buyerLoyalty riderPayoutBase }
      delivery { id status riderId }
    }
  }
`;

export const ORDER_QUERY = `
  query Order($id: String!) {
    order(id: $id) {
      id
      orderNumber
      orderCategory
      orderType
      status
      totalAmount
      goodsAmount
      deliveryFee
      platformFee
      isPaid
      isDelivered
      createdAt
      items { id productName quantity price total }
      escrow { id status totalAmount }
      delivery { id status riderId }
    }
  }
`;

export const CREATE_MARKETPLACE_ESCROW_MUTATION = `
  mutation CreateMarketplaceEscrow($orderId: String!) {
    createMarketplaceEscrow(orderId: $orderId) {
      id
      status
      totalAmount
    }
  }
`;

export const RELEASE_SELLER_AND_PLATFORM_MUTATION = `
  mutation ReleaseSellerAndPlatform($escrowId: String!) {
    releaseSellerAndPlatform(escrowId: $escrowId) {
      id
      status
    }
  }
`;

export const CONFIRM_DELIVERY_MUTATION = `
  mutation ConfirmDelivery($escrowId: String!) {
    confirmDelivery(escrowId: $escrowId) {
      id
      status
    }
  }
`;

export const DISPUTE_ESCROW_MUTATION = `
  mutation DisputeEscrow($escrowId: String!, $reason: String!) {
    disputeEscrow(escrowId: $escrowId, reason: $reason) {
      id
      status
    }
  }
`;