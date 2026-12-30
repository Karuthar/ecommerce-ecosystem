// ---- Products ----
export const PRODUCTS_QUERY = `
  query Products($category: String, $search: String) {
    products(category: $category, search: $search) {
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

export const MY_PRODUCTS_QUERY = `
  query MyProducts {
    myProducts {
      id
      name
      description
      price
      currency
      category
      subCategory
      quantity
      imageUrls
      isActive
      createdAt
    }
  }
`;

export const CREATE_PRODUCT_MUTATION = `
  mutation CreateProduct($input: CreateProductInput!) {
    createProduct(input: $input) {
      id
      name
      price
      category
      quantity
    }
  }
`;

export const UPDATE_PRODUCT_MUTATION = `
  mutation UpdateProduct($id: String!, $input: UpdateProductInput!) {
    updateProduct(id: $id, input: $input) {
      id
      name
      price
      quantity
      isActive
    }
  }
`;

export const DELETE_PRODUCT_MUTATION = `
  mutation DeleteProduct($id: String!) {
    deleteProduct(id: $id) {
      id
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
      errandType
      status
      totalAmount
      goodsAmount
      deliveryFee
      platformFee
      isPaid
      isDelivered
      createdAt
      pickupAddress
      destinationAddress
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
      errandType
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

export const MY_PRODUCT_ORDERS_QUERY = `
  query MyProductOrders {
    myProductOrders {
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
      items { id productId productName quantity price total }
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

export const ISSUE_INVOICE_MUTATION = `
  mutation IssueInvoice($escrowId: String!, $goodsAmount: Float!, $deliveryFee: Float) {
    issueInvoice(escrowId: $escrowId, goodsAmount: $goodsAmount, deliveryFee: $deliveryFee) {
      id
      status
      totalAmount
    }
  }
`;

export const ACKNOWLEDGE_INVOICE_MUTATION = `
  mutation AcknowledgeInvoice($escrowId: String!) {
    acknowledgeInvoice(escrowId: $escrowId) {
      id
      status
      payees { role amount }
    }
  }
`;

// ---- Errands ----
export const CREATE_ERRAND_ORDER_MUTATION = `
  mutation CreateErrandOrder(
    $errandDescription: String!
    $estimatedGoodsAmount: Float!
    $distanceKm: Float
    $isPeak: Boolean
    $shippingAddress: String
    $notes: String
    $errandType: String
    $pickupAddress: String
    $destinationAddress: String
  ) {
    createErrandOrder(
      errandDescription: $errandDescription
      estimatedGoodsAmount: $estimatedGoodsAmount
      distanceKm: $distanceKm
      isPeak: $isPeak
      shippingAddress: $shippingAddress
      notes: $notes
      errandType: $errandType
      pickupAddress: $pickupAddress
      destinationAddress: $destinationAddress
    ) {
      id
      orderNumber
      orderCategory
      orderType
      errandType
      totalAmount
      goodsAmount
      deliveryFee
      platformFee
      status
    }
  }
`;

export const CREATE_ERRAND_ESCROW_MUTATION = `
  mutation CreateErrandEscrow($orderId: String!) {
    createErrandEscrow(orderId: $orderId) {
      id
      status
      totalAmount
    }
  }
`;

export const QUOTE_ERRAND_QUERY = `
  query QuoteErrand($goodsAmount: Float!, $distanceKm: Float, $isPeak: Boolean) {
    quoteErrand(goodsAmount: $goodsAmount, distanceKm: $distanceKm, isPeak: $isPeak) {
      orderCategory
      goodsAmount
      deliveryFee
      platformFee
      totalAmount
      distanceKm
      isPeak
      buyerLoyalty
      riderPayout
      riderStake
      estimatedDeliveryMinutes
    }
  }
`;

// ---- Rider ----
export const MY_RIDER_PROFILE_QUERY = `
  query MyRiderProfile {
    myRiderProfile {
      id
      userId
      tier
      vehicleType
      capabilities
      isAvailable
      rating
      totalDeliveries
      heldOrderCount
      heldEarnings
      stakeBalance
      isBanned
    }
  }
`;

export const REGISTER_RIDER_MUTATION = `
  mutation RegisterRider($vehicleType: String) {
    registerRider(vehicleType: $vehicleType) {
      id
      userId
      tier
      vehicleType
      capabilities
      isAvailable
      rating
      totalDeliveries
      heldOrderCount
      heldEarnings
      stakeBalance
      isBanned
    }
  }
`;

export const AVAILABLE_DELIVERIES_QUERY = `
  query AvailableDeliveries {
    availableDeliveries {
      id
      orderId
      status
      createdAt
      order {
        id
        orderNumber
        orderCategory
        goodsAmount
        deliveryFee
        distanceKm
        description
      }
    }
  }
`;

export const MY_DELIVERIES_QUERY = `
  query MyDeliveries {
    myDeliveries {
      id
      orderId
      status
      acceptedAt
      pickedUpAt
      deliveredAt
      createdAt
      order {
        id
        orderNumber
        orderCategory
        goodsAmount
        deliveryFee
        distanceKm
        description
      }
    }
  }
`;

export const CLAIM_DELIVERY_MUTATION = `
  mutation ClaimDelivery($deliveryId: String!) {
    claimDelivery(deliveryId: $deliveryId) {
      id
      status
      riderId
    }
  }
`;

export const ACCEPT_DELIVERY_MUTATION = `
  mutation AcceptDelivery($deliveryId: String!) {
    acceptDelivery(deliveryId: $deliveryId) {
      id
      status
    }
  }
`;

export const MARK_PICKED_UP_MUTATION = `
  mutation MarkPickedUp($deliveryId: String!) {
    markPickedUp(deliveryId: $deliveryId) {
      id
      status
    }
  }
`;

export const MARK_DELIVERED_MUTATION = `
  mutation MarkDelivered($deliveryId: String!, $receiptUrl: String) {
    markDelivered(deliveryId: $deliveryId, receiptUrl: $receiptUrl) {
      id
      status
      deliveredAt
    }
  }
`;

export const UPGRADE_RIDER_MUTATION = `
  mutation UpgradeRider($stakeAmount: Float!) {
    upgradeRider(stakeAmount: $stakeAmount) {
      id
      tier
      stakeBalance
    }
  }
`;

// ---- Admin ----
export const PLATFORM_STATS_QUERY = `
  query PlatformStats {
    platformStats {
      totalUsers
      totalSellers
      totalRiders
      totalOrders
      completedOrders
      totalEscrows
      disputedEscrows
      totalPlatformFeesCollected
      totalEscrowVolume
      lossReserveBalance
    }
  }
`;

export const ALL_USERS_QUERY = `
  query AllUsers {
    allUsers {
      id
      email
      username
      role
      isActive
      isKYCVerified
      createdAt
    }
  }
`;

export const DISPUTED_ESCROWS_QUERY = `
  query DisputedEscrows {
    disputedEscrows {
      id
      orderId
      buyerId
      totalAmount
      status
      disputedAt
      resolvedAt
    }
  }
`;

export const RESOLVE_DISPUTE_MUTATION = `
  mutation ResolveDispute($escrowId: String!, $refundBuyer: Boolean!) {
    resolveDispute(escrowId: $escrowId, refundBuyer: $refundBuyer) {
      id
      status
    }
  }
`;