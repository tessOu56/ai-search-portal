import { z } from "zod";

/** Partner-facing public API card on metadata assets (external audience entry). */
export const publicPartnerApiProfileSchema = z.object({
  apiVersion: z.string().min(1),
  httpMethod: z.string().min(1),
  path: z.string().min(1),
  authModel: z.string().min(1),
  onboardingNextSteps: z.array(z.string().min(1)).min(1),
  syntheticSampleJson: z.record(z.string(), z.unknown()),
});

export type PublicPartnerApiProfileContract = z.infer<
  typeof publicPartnerApiProfileSchema
>;
