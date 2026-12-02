import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import {
  buildHistory,
  buildInternational,
  buildMethodology,
  buildOffers,
  buildSales,
  buildSummary,
  getDataset,
  latestUpdate,
} from "./market/service";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  market: router({
    summary: publicProcedure.query(async () => {
      const data = await getDataset();
      return buildSummary(data);
    }),

    offers: publicProcedure
      .input(
        z
          .object({
            type: z.string().optional(),
            capacity: z.number().optional(),
            brand: z.string().optional(),
            store: z.string().optional(),
            sort: z.string().optional(),
            query: z.string().optional(),
          })
          .optional(),
      )
      .query(async ({ input }) => {
        const data = await getDataset();
        return buildOffers(data, input ?? {});
      }),

    history: publicProcedure.query(async () => {
      const data = await getDataset();
      return buildHistory(data);
    }),

    international: publicProcedure.query(async () => {
      const data = await getDataset();
      return buildInternational(data);
    }),

    sales: publicProcedure.query(async () => {
      const data = await getDataset();
      return buildSales(data);
    }),

    methodology: publicProcedure.query(async () => {
      const data = await getDataset();
      return {
        ...buildMethodology(data),
        updatedAt: await latestUpdate(data),
      };
    }),
  }),
});

export type AppRouter = typeof appRouter;
