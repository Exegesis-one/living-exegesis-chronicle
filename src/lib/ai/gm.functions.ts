import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  mode: z.enum(["genesis", "turn"]),
  premise: z.string().max(4000),
  state: z.string().max(60000),
  action: z.string().max(2000),
  passages: z.array(z.object({ cite: z.string(), text: z.string(), genre: z.string() })).max(12),
});

export const askExegete = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    const { runGM } = await import("./gm.server");
    return runGM(data);
  });
