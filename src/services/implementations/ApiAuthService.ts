import type {
  AuthService,
  RegisterRequest,
  User,
  AuthServiceConfig,
} from '@/types';
import TokenManager from '@/services/TokenManager';

/**
 * API-based implementation of AuthService
 * Uses fetch for HTTP requests
 */
export class ApiAuthService implements AuthService {
  private baseUrl: string;
  private tokenManager: TokenManager;

  constructor(config: AuthServiceConfig) {
    this.baseUrl = config.baseUrl || 'http://localhost:3000';
    this.tokenManager = TokenManager.getInstance();
  }

  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    // TODO: Implement the makeRequest helper method
    // This should:
    // 1. Construct the full URL using this.baseUrl and endpoint
    // 2. Set up default headers including 'Content-Type': 'application/json'
    // 3. Use {credentials: 'include'} for session cookies
    // 4. Make the fetch request with the provided options
    // 5. Handle non-ok responses by throwing an error with status and message
    // 6. Return the parsed JSON response
    const url =
      this.baseUrl.replace(/\/+$/, '') + '/' + String(endpoint).replace(/^\/+/, '');

    const incoming = new Headers(options.headers || {});
    const headers = new Headers({
      Accept: 'application/json',
      'Content-Type': incoming.get('Content-Type') || 'application/json',
    });

    incoming.forEach((v, k) => headers.set(k, v));

    // add token to headers
    const token = (this.tokenManager as any)?.getToken?.();
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    // add credentials to fetch options
    const fetchOptions: RequestInit = {
      ...options,
      headers,
      credentials: 'include',
    };

    const ct = headers.get('Content-Type') || '';
    const body = (fetchOptions as any).body;
    const isJsonBody =
      ct.includes('application/json') &&
      body != null &&
      typeof body !== 'string' &&
      !(body instanceof FormData) &&
      !(body instanceof Blob) &&
      !(body instanceof ArrayBuffer);
    if (isJsonBody) {
      (fetchOptions as any).body = JSON.stringify(body);
    }

    const res = await fetch(url, fetchOptions);

    const resCT = res.headers.get('content-type') || '';
    if (!res.ok) {
      let errorPayload: any = null;
      try {
        errorPayload = resCT.includes('application/json')
          ? await res.json()
          : await res.text();
      } catch {}

      const message =
        (typeof errorPayload === 'string' && errorPayload) ||
        errorPayload?.message ||
        res.statusText ||
        `Request failed with status ${res.status}`;

        const err: any = new Error(message);
        err.status = res.status;
        err.payload = errorPayload;
        throw err;
    }

    if (res.status === 204) {
      return undefined as unknown as T;
    }

    if (resCT.includes('application/json')) {
      return (await res.json()) as T;
    }

    return (await res.text()) as unknown as T;
  }

  async login(username: string, password: string): Promise<User> {
    // TODO: Implement login method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Store the token using this.tokenManager.setToken(response.token)
    // 3. Return the user object
    //
    // See API_SPECIFICATION.md for endpoint details

    type LoginResponse = { user: User; token: string };

    try {
      const resp = await this.makeRequest<LoginResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });

      this.tokenManager.setToken(resp.token);
      return resp.user;
    } catch (e: any) {
      // handle 401 error in API Specification
      if (e?.status === 401 && (e?.payload?.error || e?.message)) {
        const msg = e.payload?.error || e.message || 'Unauthorized';
        throw Object.assign(new Error(msg), { status: 401, payload: e.payload });
      }
      throw e;
    }
  }

  async register(userData: RegisterRequest): Promise<User> {
    // TODO: Implement register method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Store the token using this.tokenManager.setToken(response.token)
    // 3. Return the user object
    //
    // See API_SPECIFICATION.md for endpoint details
    try{
      type RegisterResponse = { user: User; token: string };
      const resp = await this.makeRequest<RegisterResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(userData),
      });

      this.tokenManager.setToken(resp.token);
      return resp.user;
    } catch (e: any) {
      // handle 422 error in API Specification
      if (e?.status === 422 && Array.isArray(e?.payload?.errors)) {
        e.message = e.payload.errors.join('; ');
      }
      throw e;
    }
  }

  async logout(): Promise<void> {
    // TODO: Implement logout method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Handle errors gracefully (continue with logout even if API call fails)
    // 3. Clear the token using this.tokenManager.clearToken()
    //
    // See API_SPECIFICATION.md for endpoint details

    try {
      await this.makeRequest<{ message: string }>('/auth/logout', {
        method: 'POST',
      });
    } catch (e) {
      console.warn('Logout request failed:', e);
    } finally {
      // clear token
      this.tokenManager.clearToken();
    }
  }

  async refreshToken(): Promise<User> {
    // TODO: Implement refreshToken method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 3. Update the stored token using this.tokenManager.setToken(response.token)
    // 4. Return the user object
    //
    // See API_SPECIFICATION.md for endpoint details

    type RefreshResponse = { user: User; token: string };

    try {
      const resp = await this.makeRequest<RefreshResponse>('/auth/refresh', {
        method: 'POST',
      });

      this.tokenManager.setToken(resp.token);
      return resp.user;
    } catch (e: any) {
      if (e?.status === 401 && (e?.payload?.error || e?.message)) {
        // refresh failed usually means session invalid, clear local token
        if (typeof this.tokenManager.clearToken === 'function') {
          this.tokenManager.clearToken();
        }
        const msg = e.payload?.error || e.message || 'Unauthorized';
        throw Object.assign(new Error(msg), { status: 401, payload: e.payload });
      }
      throw e;
    }
  }

  async getCurrentUser(): Promise<User | null> {
    // TODO: Implement getCurrentUser method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Return the user object if successful
    // 3. If the request fails (e.g., session invalid), clear the token and return null
    //
    // See API_SPECIFICATION.md for endpoint details

    try {
        // 1) make request to /auth/me to get current user
        const user = await this.makeRequest<User>('/auth/me', { method: 'GET' });
        // 2) return user object if successful
        return user;
      } catch (e: any) {
        // 3) 401 error means session invalid, clear token and return null
        if (e?.status === 401) {
          if (typeof this.tokenManager.clearToken === 'function') {
            this.tokenManager.clearToken();
          }
          return null;
        }
        // other errors are thrown up, so the caller can handle them
        throw e;
      }
  }
}
