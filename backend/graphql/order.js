
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import Design from "../models/Design.js";
import Category from "../models/Category.js";

const requireAdmin = (context) => {
  if (!context.userId) {
    throw new Error("Please log in to continue");
  }

  if (context.userRole !== "admin") {
    throw new Error("Admin access required");
  }
};

const requireCustomer = async (context) => {
  if (!context.userId) {
    throw new Error("Please log in to place an order");
  }

  if (context.userRole !== "customer") {
    throw new Error("Customer access required");
  }

  const user = await User.findOne({
    _id: context.userId,
    isActive: true,
  });

  if (!user) {
    throw new Error("Customer account not found or inactive");
  }

  return user;
};

export const orderTypeDefs = /* GraphQL */ `
  enum OrderStatus {
    placed
    confirmed
    designing
    printing
    shipped
    delivered
    cancelled
  }

  enum PaymentStatus {
    pending
    paid
    failed
    refunded
  }

  enum PaymentMethod {
    razorpay
    cod
  }

  type OrderCustomer {
    id: ID!
    name: String!
    email: String!
  }

  type ShippingAddress {
    name: String!
    phone: String!
    addressLine: String!
    city: String!
    state: String!
    postalCode: String!
    country: String
  }

  type SelectedOption {
    key: String!
    value: String!
  }

  input SelectedOptionInput {
    key: String!
    value: String!
  }
type SelectedOptionDetail {
  key: String!
  label: String!
  value: String!
}

type OrderItem {
  productName: String
  quantity: Int
  unitPrice: Float
  designFileUrl: String
  selectedOptions: [SelectedOption!]
  selectedOptionDetails: [SelectedOptionDetail!]!
}

type AdminDashboardStats {
  totalProducts: Int!
  totalCategories: Int!
  totalOrders: Int!
  totalCustomers: Int!
  totalDesigns: Int!
  pendingOrders: Int!
  totalRevenue: Float!
}

type OrderStatusCount {
  status: String!
  count: Int!
}

type MonthlySales {
  month: String!
  revenue: Float!
  orders: Int!
}

type ProductPerformance {
  productName: String!
  quantitySold: Int!
  totalOrders: Int!
  revenue: Float!
}

  type Order {
    id: ID!
    orderNumber: String!
    customer: OrderCustomer!
    items: [OrderItem!]!
    shippingAddress: ShippingAddress!
    subtotal: Float!
    shippingCost: Float!
    totalAmount: Float!
    paymentStatus: PaymentStatus!
    orderStatus: OrderStatus!
    paymentMethod: String!
    paymentId: String
    createdAt: String
    updatedAt: String
  }

  input UpdateOrderStatusInput {
    orderStatus: OrderStatus!
  }

  input CreateOrderItemInput {
    productId: ID!
    quantity: Int!
    selectedOptions: [SelectedOptionInput!]
    designId: ID
  }

  input ShippingAddressInput {
    name: String!
    phone: String!
    addressLine: String!
    city: String!
    state: String!
    postalCode: String!
    country: String
  }

 extend type Query {
  orders: [Order!]!
  order(id: ID!): Order
  myOrders: [Order!]!
  adminDashboardStats: AdminDashboardStats!
  orderStatusSummary: [OrderStatusCount!]!
  monthlySales: [MonthlySales!]!
  productPerformance: [ProductPerformance!]!
}

  extend type Mutation {
    createOrder(
      items: [CreateOrderItemInput!]!
      shippingAddress: ShippingAddressInput!
      paymentMethod: PaymentMethod!
    ): Order!

    updateOrderStatus(
      id: ID!
      input: UpdateOrderStatusInput!
    ): Order!
  }
`;

export const orderResolvers = {
  Query: {

adminDashboardStats: async (_, __, context) => {
  requireAdmin(context);

  const [
    totalProducts,
    totalCategories,
    totalOrders,
    totalCustomers,
    totalDesigns,
    pendingOrders,
    totalRevenue,
  ] = await Promise.all([
    Product.countDocuments(),
    Category.countDocuments(),
    Order.countDocuments(),
    User.countDocuments({ role: "customer" }),
    Design.countDocuments(),
    Order.countDocuments({ orderStatus: "placed" }),

    Order.aggregate([
      {
        $match: {
          orderStatus: { $ne: "cancelled" },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$totalAmount" },
        },
      },
    ]).then((result) => result[0]?.total || 0),
  ]);

  return {
    totalProducts,
    totalCategories,
    totalOrders,
    totalCustomers,
    totalDesigns,
    pendingOrders,
    totalRevenue,
  };
},



monthlySales: async (_, __, context) => {
  requireAdmin(context);

  // Last 6 months, including the current month (India time)
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "numeric",
  }).formatToParts(now);

  const year = Number(parts.find((p) => p.type === "year").value);
  const month = Number(parts.find((p) => p.type === "month").value);

  const startDate = new Date(Date.UTC(year, month - 6, 1) - 330 * 60 * 1000);

  const results = await Order.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate },
        orderStatus: { $ne: "cancelled" },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: {
            format: "%Y-%m",
            date: "$createdAt",
            timezone: "Asia/Kolkata",
          },
        },
        revenue: { $sum: "$totalAmount" },
        orders: { $sum: 1 },
      },
    },
  ]);

  const salesByMonth = new Map(
    results.map((item) => [
      item._id,
      { revenue: item.revenue, orders: item.orders },
    ])
  );

  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 6 + index, 1));
    const key = `${date.getUTCFullYear()}-${String(
      date.getUTCMonth() + 1
    ).padStart(2, "0")}`;

    const sales = salesByMonth.get(key) || {
      revenue: 0,
      orders: 0,
    };

    return {
      month: key,
      revenue: sales.revenue,
      orders: sales.orders,
    };
  });
},

productPerformance: async (_, __, context) => {
  requireAdmin(context);

  const results = await Order.aggregate([
    {
      $match: {
        orderStatus: { $ne: "cancelled" },
      },
    },
    {
      $unwind: "$items",
    },
    {
      $group: {
        _id: "$items.product",
        productName: { $first: "$items.productName" },
        quantitySold: { $sum: "$items.quantity" },
        revenue: {
          $sum: {
            $multiply: [
              "$items.quantity",
              "$items.unitPrice",
            ],
          },
        },
        orderIds: { $addToSet: "$_id" },
      },
    },
    {
      $project: {
        _id: 0,
        productName: 1,
        quantitySold: 1,
        revenue: 1,
        totalOrders: { $size: "$orderIds" },
      },
    },
    {
      $sort: {
        quantitySold: -1,
        revenue: -1,
      },
    },
  ]);

  return results;
},
    orderStatusSummary: async (_, __, context) => {
  requireAdmin(context);

  const statuses = [
    "placed",
    "confirmed",
    "designing",
    "printing",
    "shipped",
    "delivered",
    "cancelled",
  ];

  const results = await Order.aggregate([
    {
      $group: {
        _id: "$orderStatus",
        count: { $sum: 1 },
      },
    },
  ]);

  return statuses.map((status) => ({
    status,
    count:
      results.find((item) => item._id === status)?.count || 0,
  }));
},


    orders: async (_, __, context) => {
      requireAdmin(context);

      return Order.find()
        .populate("user", "name email")
        .sort({ createdAt: -1 });
    },

    myOrders: async (_, __, context) => {
      const user = await requireCustomer(context);

      return Order.find({ user: user._id })
        .populate("user", "name email")
        .sort({ createdAt: -1 });
    },

    order: async (_, { id }, context) => {
      requireAdmin(context);

      if (!mongoose.isValidObjectId(id)) {
        throw new Error("Invalid order ID");
      }

      return Order.findById(id).populate("user", "name email");
    },
  },

  Mutation: {
    createOrder: async (
      _,
      { items, shippingAddress, paymentMethod },
      context
    ) => {
      try {
      const user = await requireCustomer(context);

      if (!Array.isArray(items) || items.length === 0) {
        throw new Error("Your cart is empty");
      }

      if (!["razorpay", "cod"].includes(paymentMethod)) {
        throw new Error("Invalid payment method");
      }

      const requiredAddressFields = [
        "name",
        "phone",
        "addressLine",
        "city",
        "state",
        "postalCode",
      ];

      for (const field of requiredAddressFields) {
        if (
          !shippingAddress[field] ||
          !String(shippingAddress[field]).trim()
        ) {
          throw new Error(`Please provide ${field}`);
        }
      }

      if (!/^[6-9]\d{9}$/.test(shippingAddress.phone)) {
        throw new Error("Invalid Indian mobile number");
      }

      if (!/^\d{6}$/.test(shippingAddress.postalCode)) {
        throw new Error("Invalid PIN code");
      }

      if (items.length > 50) {
        throw new Error("Too many items in one order");
      }

      const orderItems = [];
      let subtotal = 0;
      

      for (const item of items) {
        if (!mongoose.isValidObjectId(item.productId)) {
          throw new Error("Invalid product ID");
        }

        if (
          !Number.isInteger(item.quantity) ||
          item.quantity < 1 ||
          item.quantity > 1000
        ) {
          throw new Error("Invalid product quantity");
        }

        const product = await Product.findOne({
          _id: item.productId,
          isActive: true,
        });

        if (!product) {
          throw new Error("One of the products is unavailable");
        }

        if (product.stockQuantity < item.quantity) {
  throw new Error(
    `Insufficient stock for ${product.name}. Available stock: ${product.stockQuantity}`
  );
}
        // Validate the customer's selected customisation options.
        const selectedOptions = {};
        const selectedOptionDetails = [];
        let extraPricePerUnit = 0;

        const suppliedOptions = item.selectedOptions || [];

        for (const option of suppliedOptions) {
          if (!option.key || !option.value) {
            throw new Error("Invalid customisation selection");
          }

          if (selectedOptions[option.key] !== undefined) {
            throw new Error("Duplicate customisation option");
          }

          selectedOptions[option.key] = option.value;
        }

        const productOptions = product.customizationOptions || [];

        // Reject options that do not belong to this product.
        for (const selectedKey of Object.keys(selectedOptions)) {
          const matchingGroup = productOptions.find(
            (group) => group.key === selectedKey
          );

          if (!matchingGroup) {
            throw new Error(
              `Invalid customisation option: ${selectedKey}`
            );
          }
        }

        // Validate required groups and selected choices.
        for (const group of productOptions) {
          const selectedValue = selectedOptions[group.key];

          if (group.required && !selectedValue) {
            throw new Error(
              `Please select ${group.label}`
            );
          }

          if (!selectedValue) {
            continue;
          }

          const matchingChoice = group.choices.find(
            (choice) => choice.value === selectedValue
          );

          if (!matchingChoice) {
            throw new Error(
              `Invalid selection for ${group.label}`
            );
          }

          extraPricePerUnit +=
            Number(matchingChoice.priceAdjustment) || 0;

          selectedOptionDetails.push({
            key: group.key,
            label: group.label,
            value: matchingChoice.label,
          });
        }

        // Use an exact quantity tier when one is configured.
        const quantityTier = (product.quantityPricing || []).find(
          (tier) => tier.quantity === item.quantity
        );

        const baseLineTotal = quantityTier
          ? Number(quantityTier.totalPrice)
          : Number(product.basePrice) * item.quantity;

        // Customisation charges apply to each unit.
        const lineTotal =
          baseLineTotal + extraPricePerUnit * item.quantity;

        const unitPrice = lineTotal / item.quantity;

        subtotal += lineTotal;

        
let designId = null;
let designFileUrl = "";

if (item.designId) {
  if (!mongoose.isValidObjectId(item.designId)) {
    throw new Error("Invalid design ID");
  }

  const design = await Design.findOne({
    _id: item.designId,
    user: user._id,
    product: product._id,
  });

  if (!design) {
    throw new Error("Saved design not found for this product");
  }

  designId = design._id;
  designFileUrl = design.previewImageUrl || "";
}

orderItems.push({
  product: product._id,
  productName: product.name,
  quantity: item.quantity,
  unitPrice,
  selectedOptions,
  selectedOptionDetails,
  designId,
  designFileUrl,
});

      }

      // Shipping is temporarily free.
      const shippingCost = 0;
      const totalAmount = subtotal + shippingCost;

      const orderNumber =
        `PC-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    
      // Reserve stock safely before creating the order.
      const reservedItems = [];

      try {
        for (const item of orderItems) {
          const result = await Product.updateOne(
            {
              _id: item.product,
              isActive: true,
              stockQuantity: { $gte: item.quantity },
            },
            {
              $inc: { stockQuantity: -item.quantity },
            }
          );

          if (result.modifiedCount !== 1) {
            throw new Error(
              `Insufficient stock for ${item.productName}. Please check available stock.`
            );
          }

          reservedItems.push(item);
        }
      } catch (error) {
        // Restore stock if any reservation fails.
        for (const item of reservedItems) {
          await Product.updateOne(
            { _id: item.product },
            { $inc: { stockQuantity: item.quantity } }
          );
        }

        throw error;
      }

      let order;

      try {
        order = await Order.create({
          orderNumber,
          user: user._id,
          items: orderItems,
          shippingAddress: {
            name: shippingAddress.name.trim(),
            phone: shippingAddress.phone.trim(),
            addressLine: shippingAddress.addressLine.trim(),
            city: shippingAddress.city.trim(),
            state: shippingAddress.state.trim(),
            postalCode: shippingAddress.postalCode.trim(),
            country: shippingAddress.country?.trim() || "India",
          },
          subtotal,
          shippingCost,
          totalAmount,
          paymentMethod,
          paymentStatus: "pending",
          orderStatus: "placed",
        });
      } catch (error) {
        // Restore stock if order creation fails.
        for (const item of reservedItems) {
          await Product.updateOne(
            { _id: item.product },
            { $inc: { stockQuantity: item.quantity } }
          );
        }

        throw error;
      }
      return await order.populate("user", "name email");
      } catch (error) {
        console.error('CREATE ORDER FAILED:', error);
        throw error;
      }
      },

    updateOrderStatus: async (_, { id, input }, context) => {
  requireAdmin(context);

  if (!mongoose.isValidObjectId(id)) {
    throw new Error("Invalid order ID");
  }

  // Handle normal status updates.
  if (input.orderStatus !== "cancelled") {
    const order = await Order.findOneAndUpdate(
      {
        _id: id,
        orderStatus: { $ne: "cancelled" },
      },
      { $set: { orderStatus: input.orderStatus } },
      {
        new: true,
        runValidators: true,
      }
    ).populate("user", "name email");

    if (!order) {
      throw new Error("Order not found or already cancelled");
    }

    return order;
  }

  // Atomically mark the order as cancelled and claim stock restoration.
  const claimedOrder = await Order.findOneAndUpdate(
    {
      _id: id,
      orderStatus: { $ne: "cancelled" },
    stockRestored: { $ne: true },
    },
    {
      $set: {
        orderStatus: "cancelled",
        stockRestored: true,
      },
    },
    { new: false }
  );

  if (!claimedOrder) {
    const existingOrder = await Order.findById(id);

    if (!existingOrder) {
      throw new Error("Order not found");
    }

    if (existingOrder.orderStatus === "cancelled") {
      return existingOrder.populate("user", "name email");
    }

    throw new Error("Could not cancel this order. Please try again.");
  }

  const restoredItems = [];

  try {
    for (const item of claimedOrder.items) {
      const result = await Product.updateOne(
        { _id: item.product },
        { $inc: { stockQuantity: item.quantity } }
      );

      if (result.matchedCount !== 1) {
        throw new Error(`Product not found: ${item.productName}`);
      }

      restoredItems.push(item);
    }
  } catch (error) {
    // Undo any stock restoration completed before the error.
    for (const item of restoredItems) {
      await Product.updateOne(
        { _id: item.product },
        { $inc: { stockQuantity: -item.quantity } }
      );
    }

    // Allow the cancellation to be retried.
    await Order.updateOne(
      { _id: id, stockRestored: true },
      {
        $set: {
          orderStatus: claimedOrder.orderStatus,
          stockRestored: false,
        },
      }
    );

    throw error;
  }
  return Order.findById(id).populate("user", "name email");
    },
  },

  Order: {
    id: (order) => order._id.toString(),

    customer: (order) => order.user,

    items: (order) =>
      order.items.map((item) => ({
        ...item.toObject(),
        productId: item.product?.toString() || null,
        selectedOptions: Array.from(
          item.selectedOptions?.entries?.() || []
        ).map(([key, value]) => ({ key, value })),
        selectedOptionDetails: item.selectedOptionDetails || [],
      })),

    createdAt: (order) => order.createdAt?.toISOString() ?? null,

    updatedAt: (order) => order.updatedAt?.toISOString() ?? null,
  },

  OrderCustomer: {
    id: (user) => user._id.toString(),
  },
};