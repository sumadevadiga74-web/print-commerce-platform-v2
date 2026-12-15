
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const authTypeDefs = /* GraphQL */ `
  type AuthUser {
    id: ID!
    name: String!
    email: String!
    role: String!
  }

  type AuthPayload {
    token: String!
    user: AuthUser!
  }

  type Customer {
    id: ID!
    name: String!
    email: String!
    role: String!
    isActive: Boolean!
    createdAt: String
  }

  extend type Query {
    me: AuthUser
    customers: [Customer!]!
  }

  extend type Mutation {
    register(
      name: String!
      email: String!
      password: String!
    ): AuthPayload!

    login(
      email: String!
      password: String!
    ): AuthPayload!
  }
`;

const createToken = (user) => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    {
      userId: user._id.toString(),
      role: user.role,
    },
    secret,
    { expiresIn: "7d" }
  );
};

export const authResolvers = {
  Query: {
    me: async (_, __, context) => {
      if (!context.userId) {
        return null;
      }

      return User.findOne({
        _id: context.userId,
        isActive: true,
      });
    },

    customers: async (_, __, context) => {
      if (!context.userId) {
        throw new Error("Please log in to continue");
      }

      if (context.userRole !== "admin") {
        throw new Error("Admin access required");
      }

      return User.find({ role: "customer" })
        .select("name email role isActive createdAt")
        .sort({ createdAt: -1 });
    },
  },

  Mutation: {
    register: async (_, { name, email, password }) => {
      if (password.length < 8) {
        throw new Error("Password must contain at least 8 characters");
      }

      const normalizedEmail = email.trim().toLowerCase();

      const existingUser = await User.findOne({
        email: normalizedEmail,
      });

      if (existingUser) {
        throw new Error("An account with this email already exists");
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const user = await User.create({
        name,
        email: normalizedEmail,
        passwordHash,
        role: "customer",
      });

      return {
        token: createToken(user),
        user,
      };
    },

    login: async (_, { email, password }) => {
      console.log("LOGIN STARTED");

      const user = await User.findOne({
        email: email.trim().toLowerCase(),
        isActive: true,
      }).select("+passwordHash");

      console.log("USER DATABASE QUERY COMPLETED");

      if (!user) {
        throw new Error("Invalid email or password");
      }

      const passwordMatches = await bcrypt.compare(
        password,
        user.passwordHash
      );

      if (!passwordMatches) {
        throw new Error("Invalid email or password");
      }

      return {
        token: createToken(user),
        user,
      };
    },
  },

  AuthUser: {
    id: (user) => user._id.toString(),
  },
};

export const customerResolvers = {
  Customer: {
    id: (customer) => customer._id.toString(),
    createdAt: (customer) =>
      customer.createdAt?.toISOString() ?? null,
  },
};
