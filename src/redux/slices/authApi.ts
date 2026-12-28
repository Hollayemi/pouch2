import { API_ROUTES } from "../config/apiRoutes";
import type {
  ApiSuccess,
  AuthPayload,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  RegisterResponse,
  ResendOtpRequest,
  VerifyOtpRequest,
  VerifyOtpResponse,
} from "../types";
import baseApi from "./baseApi";

/**
 * Auth — sign in, sign up (with a one-time code) and password reset.
 *
 *  POST /auth/login            login
 *  POST /auth/register         register     (sends the code; no account yet)
 *  POST /auth/otp/verify       verifyOtp    (signup: creates the account and signs in)
 *  POST /auth/otp/resend       resendOtp
 *  POST /auth/forgot-password  forgotPassword
 *
 * The access token these return is stored by <SessionSync /> in redux/provider.tsx
 * (see sessionSlice.ts); axiosBaseQuery attaches it to every later request.
 */
export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<ApiSuccess<AuthPayload>, LoginRequest>({
      query: (body) => ({ url: API_ROUTES.auth.login, method: "POST", data: body }),
    }),

    register: builder.mutation<ApiSuccess<RegisterResponse>, RegisterRequest>({
      query: (body) => ({ url: API_ROUTES.auth.register, method: "POST", data: body }),
    }),

    verifyOtp: builder.mutation<ApiSuccess<VerifyOtpResponse>, VerifyOtpRequest>({
      query: (body) => ({ url: API_ROUTES.auth.verifyOtp, method: "POST", data: body }),
    }),

    resendOtp: builder.mutation<ApiSuccess<RegisterResponse>, ResendOtpRequest>({
      query: (body) => ({ url: API_ROUTES.auth.resendOtp, method: "POST", data: body }),
    }),

    forgotPassword: builder.mutation<ApiSuccess<RegisterResponse>, ForgotPasswordRequest>({
      query: (body) => ({ url: API_ROUTES.auth.forgotPassword, method: "POST", data: body }),
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useVerifyOtpMutation,
  useResendOtpMutation,
  useForgotPasswordMutation,
} = authApi;
