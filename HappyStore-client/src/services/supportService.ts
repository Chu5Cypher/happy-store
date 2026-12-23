import { apiRequest } from './api';

export type SupportMessage = {
  id: number;
  userId: number;
  senderRole: 'customer' | 'admin';
  topic: string | null;
  text: string;
  createdAt: string;
};

export type SupportConversation = {
  userId: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  messageCount: number;
  latestSenderRole: 'customer' | 'admin';
  latestMessage: string;
  latestMessageAt: string;
};

export type SupportMessageResult = {
  message: SupportMessage;
  emailNotification: 'sent' | 'not_configured' | 'failed';
};

export function mergeSupportMessages(
  current: SupportMessage[],
  latest: SupportMessage[]
): SupportMessage[] {
  if (
    current.length === latest.length &&
    latest.every((message, index) => message.id === current[index]?.id)
  ) {
    return current;
  }
  const byId = new Map<number, SupportMessage>();
  for (const message of current) byId.set(message.id, message);
  for (const message of latest) byId.set(message.id, message);
  return [...byId.values()].sort((left, right) => left.id - right.id);
}

export function getMySupportMessages(signal?: AbortSignal) {
  return apiRequest<SupportMessage[]>('/support/messages', { signal });
}

export function sendSupportMessage(
  input: { text: string; topic?: string },
  signal?: AbortSignal
) {
  return apiRequest<SupportMessageResult>('/support/messages', {
    method: 'POST',
    body: JSON.stringify(input),
    signal,
  });
}

export function getSupportConversations(signal?: AbortSignal) {
  return apiRequest<SupportConversation[]>('/support/admin/conversations', {
    signal,
  });
}

export function getSupportConversationMessages(
  userId: number,
  signal?: AbortSignal
) {
  return apiRequest<SupportMessage[]>(
    `/support/admin/conversations/${userId}/messages`,
    { signal }
  );
}

export function sendAdminSupportMessage(
  userId: number,
  text: string,
  signal?: AbortSignal
) {
  return apiRequest<SupportMessageResult>(
    `/support/admin/conversations/${userId}/messages`,
    {
      method: 'POST',
      body: JSON.stringify({ text }),
      signal,
    }
  );
}
