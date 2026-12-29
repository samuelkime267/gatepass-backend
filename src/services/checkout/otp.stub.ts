/**
 * Checkout OTP stub (not implemented yet).
 * Future checkout flow can integrate this contract without changing callers.
 */
export type CheckoutOtpRequest = {
  email: string;
  orderReference?: string;
};

export type CheckoutOtpVerification = {
  email: string;
  otp: string;
  orderReference?: string;
};

export async function requestCheckoutOtp(_input: CheckoutOtpRequest): Promise<{ message: string }> {
  return { message: "Checkout OTP flow is not implemented yet." };
}

export async function verifyCheckoutOtp(
  _input: CheckoutOtpVerification,
): Promise<{ verified: boolean }> {
  return { verified: false };
}
