
const API_URL = "http://localhost:5001/api/auth";

export interface AuthUser {
  id: number;
  name: string | null;
  email: string;
}

interface AuthResponse {
  message: string;
  user: AuthUser;
  token?: string;
}

async function request<T>(
  endpoint: string,
  data: Record<string, string>
): Promise<T> {
  const response = await fetch(`${API_URL}/${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Something went wrong");
  }

  return result as T;
}

export async function registerUser(
  name: string,
  email: string,
  password: string
): Promise<AuthResponse> {
  return request<AuthResponse>("register", {
    name,
    email,
    password,
  });
}

export async function loginUser(
  email: string,
  password: string
): Promise<AuthResponse> {
  const result = await request<AuthResponse>("login", {
    email,
    password,
  });

  if (!result.token) {
    throw new Error("Login response did not include a token");
  }

  return result;
}