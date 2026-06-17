import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("E-mail invalido.").max(180),
  password: z.string().min(6, "Senha deve ter no minimo 6 caracteres.").max(128)
});

export type LoginInput = z.infer<typeof loginSchema>;
