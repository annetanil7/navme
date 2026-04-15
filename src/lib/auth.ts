import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET ?? "super-dev-secret-change-me";

export type AuthTokenPayload = {
  userId: string;
  email: string;
  role: "USER" | "ADMIN";
};

export function signAuthToken(payload: AuthTokenPayload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as AuthTokenPayload;
  } catch {
    return null;
  }
}
