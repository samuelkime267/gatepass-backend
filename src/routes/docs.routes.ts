import { Router } from "express";
import { apiReference } from "@scalar/express-api-reference";

export const docsRoutes = Router();

const jsonResponse = (description: string, dataSchema: Record<string, unknown>) => ({
  description,
  content: {
    "application/json": {
      schema: {
        type: "object",
        properties: {
          status: { type: "string", example: "success" },
          message: { type: "string", example: description },
          data: dataSchema,
        },
        required: ["status", "message", "data"],
      },
    },
  },
});

const errorResponse = (description: string) => ({
  description,
  content: {
    "application/json": {
      schema: {
        type: "object",
        properties: {
          status: { type: "string", example: "error" },
          message: { type: "string", example: description },
          data: { nullable: true, example: null },
        },
        required: ["status", "message", "data"],
      },
    },
  },
});

const userSchema = {
  type: "object",
  properties: {
    id: { type: "integer", example: 1 },
    email: { type: "string", format: "email", example: "jane@example.com" },
    name: { type: "string", nullable: true, example: "Jane Doe" },
    role: { type: "string", example: "USER" },
    isEmailVerified: { type: "boolean", example: false },
    provider: { type: "string", nullable: true, example: "credentials" },
    googleId: { type: "string", nullable: true, example: null },
    createdAt: { type: "string", format: "date-time" },
    updatedAt: { type: "string", format: "date-time" },
    deletedAt: { type: "string", format: "date-time", nullable: true, example: null },
  },
};

const authDataSchema = {
  type: "object",
  properties: {
    user: userSchema,
    accessToken: { type: "string", example: "jwt-access-token" },
  },
};

const messageDataSchema = {
  type: "object",
  nullable: true,
  example: null,
};

const openApiSpec = {
  openapi: "3.1.0",
  info: {
    title: "GatePass API",
    version: "1.0.0",
    description:
      "GatePass backend API. Standard response shape: { status, message, data }. Auth uses Bearer access token or cookies. Refresh tokens are only set in httpOnly cookies (never returned in JSON response bodies).",
  },
  servers: [{ url: "/" }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      cookieAuth: { type: "apiKey", in: "cookie", name: "accessToken" },
    },
    schemas: {
      RegisterRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          name: { type: "string", example: "Jane Doe" },
          email: { type: "string", format: "email", example: "jane@example.com" },
          password: { type: "string", minLength: 8, example: "Password123!" },
        },
      },
      LoginRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", format: "email", example: "jane@example.com" },
          password: { type: "string", example: "Password123!" },
        },
      },
      RefreshRequest: {
        type: "object",
        description: "No body required. Refresh token is read from httpOnly cookie.",
        properties: {},
      },
      VerifyEmailRequest: {
        type: "object",
        required: ["email", "otp"],
        properties: {
          email: { type: "string", format: "email", example: "jane@example.com" },
          otp: { type: "string", example: "123456" },
        },
      },
      ResendOtpRequest: {
        type: "object",
        required: ["email"],
        properties: { email: { type: "string", format: "email", example: "jane@example.com" } },
      },
      ForgotPasswordRequest: {
        type: "object",
        required: ["email"],
        properties: { email: { type: "string", format: "email", example: "jane@example.com" } },
      },
      ResetPasswordRequest: {
        type: "object",
        required: ["email", "token", "newPassword"],
        properties: {
          email: { type: "string", format: "email", example: "jane@example.com" },
          token: { type: "string", example: "reset-token-from-email" },
          newPassword: { type: "string", minLength: 8, example: "NewPassword123!" },
        },
      },
    },
  },
  paths: {
    "/health": {
      get: {
        summary: "Health check",
        responses: {
          "200": jsonResponse("Server is healthy", {
            type: "object",
            properties: {
              uptime: { type: "number", example: 12.34 },
              timestamp: { type: "string", format: "date-time" },
            },
          }),
        },
      },
    },
    "/auth/register": {
      post: {
        summary: "Register",
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/RegisterRequest" } },
          },
        },
        responses: {
          "201": jsonResponse("Registration successful. OTP sent to email.", {
            type: "object",
            properties: { user: userSchema },
          }),
          "400": errorResponse("Validation error"),
          "409": errorResponse("Email already in use"),
        },
      },
    },
    "/auth/login": {
      post: {
        summary: "Login",
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/LoginRequest" } },
          },
        },
        responses: {
          "200": jsonResponse("Login successful", authDataSchema),
          "400": errorResponse("Validation error"),
          "401": errorResponse("Invalid credentials"),
          "403": jsonResponse("Email not verified. A new OTP has been sent.", {
            type: "object",
            properties: {
              user: userSchema,
              requiresEmailVerification: { type: "boolean", example: true },
            },
          }),
        },
      },
    },
    "/auth/refresh": {
      post: {
        summary: "Refresh tokens",
        description: "Uses refresh token from httpOnly cookie and sets rotated tokens in cookies.",
        responses: {
          "200": jsonResponse("Token refreshed", authDataSchema),
          "400": errorResponse("Refresh token is required"),
          "401": errorResponse("Invalid refresh token"),
        },
      },
    },
    "/auth/verify-email": {
      post: {
        summary: "Verify email OTP",
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/VerifyEmailRequest" } },
          },
        },
        responses: {
          "200": jsonResponse("Email verified successfully.", authDataSchema),
          "400": errorResponse("Invalid or expired OTP"),
        },
      },
    },
    "/auth/resend-otp": {
      post: {
        summary: "Resend verification OTP",
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/ResendOtpRequest" } },
          },
        },
        responses: {
          "200": jsonResponse("If the account exists, an OTP has been sent.", messageDataSchema),
          "400": errorResponse("Validation error"),
        },
      },
    },
    "/auth/forgot-password": {
      post: {
        summary: "Request password reset",
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/ForgotPasswordRequest" } },
          },
        },
        responses: {
          "200": jsonResponse(
            "If the account exists, a reset link has been sent.",
            messageDataSchema,
          ),
          "400": errorResponse("Validation error"),
        },
      },
    },
    "/auth/reset-password": {
      post: {
        summary: "Reset password",
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/ResetPasswordRequest" } },
          },
        },
        responses: {
          "200": jsonResponse("Password reset successful. Please log in.", messageDataSchema),
          "400": errorResponse("Invalid or expired reset token"),
        },
      },
    },
    "/auth/google": {
      get: {
        summary: "Start Google OAuth",
        responses: { "302": { description: "Redirect to Google" } },
      },
    },
    "/auth/google/callback": {
      get: {
        summary: "Google OAuth callback",
        responses: { "302": { description: "Redirect to frontend with tokens" } },
      },
    },
    "/auth/logout": {
      post: {
        summary: "Logout",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: {
          "200": jsonResponse("Logged out successfully", messageDataSchema),
          "401": errorResponse("Unauthorized"),
        },
      },
    },
    "/auth/me": {
      get: {
        summary: "Get current user",
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: {
          "200": jsonResponse("OK", {
            type: "object",
            properties: { user: userSchema },
          }),
          "401": errorResponse("Unauthorized"),
        },
      },
    },
  },
} as const;

docsRoutes.get("/openapi.json", (_req, res) => {
  res.json(openApiSpec);
});

docsRoutes.use(
  "/",
  apiReference({
    theme: "default",
    url: "/docs/openapi.json",
  }),
);
