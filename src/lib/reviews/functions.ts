import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import {
  adminCustomerReviewListSchema,
  customerReviewListSchema,
  customerReviewSchema,
  moderateCustomerReviewSchema,
} from "./input";

export const submitCustomerReview = createServerFn({ method: "POST" })
  .validator(customerReviewSchema)
  .handler(async ({ data }) => {
    const { createCustomerReview } = await import("./service.server");
    return createCustomerReview(data);
  });

export const getApprovedCustomerReviews = createServerFn({ method: "GET" })
  .validator(customerReviewListSchema)
  .handler(async ({ data }) => {
    const { listApprovedCustomerReviews } = await import("./service.server");
    return listApprovedCustomerReviews(data);
  });

async function getAdminEmail(bearerToken?: string) {
  const { getSessionUser } = await import("@/lib/auth/verify.server");
  const user = await getSessionUser(bearerToken);
  if (!user?.email) {
    const { CustomerReviewError } = await import("./service.server");
    throw new CustomerReviewError("Sign in with an authorized admin account to continue.", 403);
  }
  return user.email;
}

export const listAdminCustomerReviews = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator(adminCustomerReviewListSchema)
  .handler(async ({ data, context }) => {
    const email = await getAdminEmail(context.bearerToken);
    const { listAdminCustomerReviews: listReviews } = await import("./service.server");
    return listReviews(data, email);
  });

export const moderateAdminCustomerReview = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(moderateCustomerReviewSchema)
  .handler(async ({ data, context }) => {
    const email = await getAdminEmail(context.bearerToken);
    const { moderateAdminCustomerReview: moderateReview } = await import("./service.server");
    return moderateReview(data, email);
  });
