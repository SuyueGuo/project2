import type { ChatService } from '@/types';
import type {
  Conversation,
  CreateConversationRequest,
  UpdateConversationRequest,
  Message,
  SendMessageRequest,
  ExpertProfile,
  ExpertQueue,
  ExpertAssignment,
  UpdateExpertProfileRequest,
} from '@/types';
import TokenManager from '@/services/TokenManager';

interface ApiChatServiceConfig {
  baseUrl: string;
  timeout: number;
  retryAttempts: number;
}

/**
 * API implementation of ChatService for production use
 * Uses fetch for HTTP requests
 */
export class ApiChatService implements ChatService {
  private baseUrl: string;
  private tokenManager: TokenManager;

  constructor(config: ApiChatServiceConfig) {
    this.baseUrl = config.baseUrl;
    this.tokenManager = TokenManager.getInstance();
  }

  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    // TODO: Implement the makeRequest helper method
    // This should:
    // 1. Construct the full URL using this.baseUrl and endpoint
    // 2. Get the token using this.tokenManager.getToken()
    // 3. Set up default headers including 'Content-Type': 'application/json'
    // 4. Add Authorization header with Bearer token if token exists
    // 5. Make the fetch request with the provided options
    // 6. Handle non-ok responses by throwing an error with status and message
    // 7. Return the parsed JSON response

    // 1) construct the full URL using this.baseUrl and endpoint
    const url = new URL(endpoint, this.baseUrl).toString();

    // 2) get the token using this.tokenManager.getToken()
    const token = await this.tokenManager.getToken?.();

    // 3) merge/normalize headers
    const headers = new Headers(options.headers || {});

    // 4) determine whether to set Content-Type and whether to stringify based on the body type
    let body = (options as any).body;
    const isFormLike =
      typeof FormData !== "undefined" && body instanceof FormData ||
      typeof Blob !== "undefined" && body instanceof Blob ||
      typeof URLSearchParams !== "undefined" && body instanceof URLSearchParams ||
      (typeof ReadableStream !== "undefined" && body instanceof ReadableStream);

    // only use JSON if there is a body and it is not a form/binary stream
    if (body != null && !isFormLike) {
      if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
      // if it is a normal object and the Content-Type is JSON, automatically stringify
      const ct = headers.get("Content-Type") || "";
      if (ct.includes("application/json") && typeof body === "object") {
        body = JSON.stringify(body);
      }
    }

    // 5) append Authorization (if there is a token)
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    const fetchOptions: RequestInit = {
      // default GET (unless the caller explicitly passes a method)
      method: options.method || "GET",
      ...options,
      headers,
      body, // use the possibly stringified body
      credentials: 'include', // Include cookies for session-based auth
    };

    // 6) make the fetch request
    const res = await fetch(url, fetchOptions);

    const contentType = res.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");

    // 7) throw an error if not ok, parse the error message as much as possible
    if (!res.ok) {
      let parsed: any = undefined;
      try {
        parsed = isJson ? await res.json() : await res.text();
      } catch {
        // ignore parsing failure, keep parsed = undefined
      }

      const message =
        typeof parsed === "string"
          ? parsed
          : parsed?.message || `${res.status} ${res.statusText}`;

      const error = new Error(message) as Error & { status?: number; data?: any };
      error.status = res.status;
      error.data = parsed;
      throw error;
    }

    // 8) return undefined if there is no content (decided by the caller whether T accepts it)
    if (res.status === 204) {
      return undefined as unknown as T;
    }

    // 9) parse and return the data
    const data = isJson ? await res.json() : await res.text();
    return data as T;
  }

  // Conversations
  async getConversations(): Promise<Conversation[]> {
    // TODO: Implement getConversations method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Return the array of conversations
    //
    // See API_SPECIFICATION.md for endpoint details

    return this.makeRequest<Conversation[]>('/conversations', {
      method: 'GET',
    });
  }

  async getConversation(_id: string): Promise<Conversation> {
    // TODO: Implement getConversation method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Return the conversation object
    //
    // See API_SPECIFICATION.md for endpoint details

    return this.makeRequest<Conversation>(
      `/conversations/${encodeURIComponent(_id)}`,
      { method: 'GET' }
    );
  }

  async createConversation(
    request: CreateConversationRequest
  ): Promise<Conversation> {
    // TODO: Implement createConversation method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Return the created conversation object
    //
    // See API_SPECIFICATION.md for endpoint details

    return this.makeRequest<Conversation>('/conversations', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async updateConversation(
    id: string,
    request: UpdateConversationRequest
  ): Promise<Conversation> {
    // SKIP, not currently used by application

    throw new Error('updateConversation method not implemented');
  }

  async deleteConversation(id: string): Promise<void> {
    // SKIP, not currently used by application

    throw new Error('deleteConversation method not implemented');
  }

  // Messages
  async getMessages(conversationId: string): Promise<Message[]> {
    // TODO: Implement getMessages method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Return the array of messages
    //
    // See API_SPECIFICATION.md for endpoint details

    return this.makeRequest<Message[]>(
      `/conversations/${encodeURIComponent(conversationId)}/messages`,
      { method: 'GET' }
    );
  }

  async sendMessage(request: SendMessageRequest): Promise<Message> {
    // TODO: Implement sendMessage method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Return the created message object
    //
    // See API_SPECIFICATION.md for endpoint details

    return this.makeRequest<Message>('/messages', {
      method: 'POST',
      body: JSON.stringify(request), // { conversationId: string; content: string }
    });
  }

  async markMessageAsRead(messageId: string): Promise<void> {
    // SKIP, not currently used by application

    throw new Error('markMessageAsRead method not implemented');
  }

  // Expert-specific operations
  async getExpertQueue(): Promise<ExpertQueue> {
    // TODO: Implement getExpertQueue method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Return the expert queue object with waitingConversations and assignedConversations
    //
    // See API_SPECIFICATION.md for endpoint details

    return this.makeRequest<ExpertQueue>('/expert/queue', {
      method: 'GET',
    });
  }

  async claimConversation(conversationId: string): Promise<void> {
    // TODO: Implement claimConversation method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Return void (no response body expected)
    //
    // See API_SPECIFICATION.md for endpoint details

    await this.makeRequest<{ success: boolean }>(
      `/expert/conversations/${encodeURIComponent(conversationId)}/claim`,
      { method: 'POST' }
    );
  }

  async unclaimConversation(conversationId: string): Promise<void> {
    // TODO: Implement unclaimConversation method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Return void (no response body expected)
    //
    // See API_SPECIFICATION.md for endpoint details

    await this.makeRequest<{ success: boolean }>(
      `/expert/conversations/${encodeURIComponent(conversationId)}/unclaim`,
      { method: 'POST' }
    );
  }

  async getExpertProfile(): Promise<ExpertProfile> {
    // TODO: Implement getExpertProfile method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Return the expert profile object
    //
    // See API_SPECIFICATION.md for endpoint details

    return this.makeRequest<ExpertProfile>('/expert/profile', {
      method: 'GET',
    });
  }

  async updateExpertProfile(
    request: UpdateExpertProfileRequest
  ): Promise<ExpertProfile> {
    // TODO: Implement updateExpertProfile method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Return the updated expert profile object
    //
    // See API_SPECIFICATION.md for endpoint details

    return this.makeRequest<ExpertProfile>('/expert/profile', {
      method: 'PUT',
      body: JSON.stringify(request), // { bio?: string; knowledgeBaseLinks?: string[] }
    });
  }

  async getExpertAssignmentHistory(): Promise<ExpertAssignment[]> {
    // TODO: Implement getExpertAssignmentHistory method
    // This should:
    // 1. Make a request to the appropriate endpoint
    // 2. Return the array of expert assignments
    //
    // See API_SPECIFICATION.md for endpoint details

    return this.makeRequest<ExpertAssignment[]>('/expert/assignments/history', {
      method: 'GET',
    });
  }
}
