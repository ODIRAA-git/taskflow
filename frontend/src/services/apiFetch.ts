// fetch wrapper that sends the JWT and sends the user back to login when it is rejected
export const apiFetch = async (url: string, init: RequestInit = {}) => {
  const token = sessionStorage.getItem("token");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, { ...init, headers });

  if (response.status === 401) {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    window.location.assign("/login");
  }

  return response;
};
