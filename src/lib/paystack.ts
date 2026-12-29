import crypto from "crypto";
import { env } from "@/config";

const BASE_URL = "https://api.paystack.co";

type PaystackInitResponse = {
  status: boolean;
  message: string;
  data?: { authorization_url: string; access_code: string; reference: string };
};

type PaystackVerifyResponse = {
  status: boolean;
  message: string;
  data?: { status: string; reference: string; amount: number; id?: number };
};

function getSecret(): string {
  if (!env.PAYSTACK_SECRET_KEY) {
    throw Object.assign(new Error("Paystack is not configured"), { statusCode: 500 });
  }
  return env.PAYSTACK_SECRET_KEY;
}

async function paystackFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${getSecret()}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const data = (await res.json()) as T;
  if (!res.ok) {
    const msg = (data as { message?: string }).message ?? "Paystack request failed";
    throw Object.assign(new Error(msg), { statusCode: 502, data });
  }
  return data;
}

export async function initializePaystackTransaction(input: {
  email: string;
  amount: number; // kobo
  reference: string;
  callbackUrl?: string;
  metadata?: Record<string, unknown>;
}): Promise<{ authorizationUrl: string; accessCode: string; reference: string }> {
  const data = await paystackFetch<PaystackInitResponse>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      amount: input.amount,
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata,
    }),
  });
  if (!data.status || !data.data) {
    throw Object.assign(new Error(data.message || "Paystack init failed"), { statusCode: 502 });
  }
  return {
    authorizationUrl: data.data.authorization_url,
    accessCode: data.data.access_code,
    reference: data.data.reference,
  };
}

export async function verifyPaystackTransaction(
  reference: string,
): Promise<PaystackVerifyResponse> {
  return paystackFetch<PaystackVerifyResponse>(
    `/transaction/verify/${encodeURIComponent(reference)}`,
  );
}

export async function createPaystackRefund(input: {
  transaction: string; // reference or id
  amount?: number; // kobo
}): Promise<{ status: boolean; message: string }> {
  return paystackFetch("/refund", {
    method: "POST",
    body: JSON.stringify({ transaction: input.transaction, amount: input.amount }),
  });
}

export function verifyPaystackSignature(rawBody: Buffer, signature: string): boolean {
  const hash = crypto.createHmac("sha512", getSecret()).update(rawBody).digest("hex");
  return hash === signature;
}
