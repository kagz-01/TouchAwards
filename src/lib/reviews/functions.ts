import { createServerFn } from "@tanstack/react-start";
import { adminMiddleware } from "@/lib/auth/middleware";
import {
  adminCustomerReviewListSchema,
  customerReviewListSchema,
  customerReviewSchema,
  deleteCustomerReviewSchema,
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

export const listAdminCustomerReviews = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .validator(adminCustomerReviewListSchema)
  .handler(async ({ data, context }) => {
    const { listAdminCustomerReviews: listReviews } = await import("./service.server");
    return listReviews(data, context.adminActor);
  });

export const moderateAdminCustomerReview = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(moderateCustomerReviewSchema)
  .handler(async ({ data, context }) => {
    const { moderateAdminCustomerReview: moderateReview } = await import("./service.server");
    return moderateReview(data, context.adminActor);
  });

export const removeAdminCustomerReview = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(deleteCustomerReviewSchema)
  .handler(async ({ data, context }) => {
    const { deleteAdminCustomerReview: removeReview } = await import("./service.server");
    return removeReview(data, context.adminActor);
  });
