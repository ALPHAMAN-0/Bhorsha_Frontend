import type { ChatMessage, Passenger } from './types';

/** Both sources (the socket and GET /rides/:id/chat) merged: oldest first, each message once. */
export function mergeMessages(
  known: ChatMessage[],
  more: ChatMessage[],
): ChatMessage[] {
  const byId = new Map([...known, ...more].map((m) => [m.id, m]));
  return byId.size === known.length
    ? known
    : [...byId.values()].sort((a, b) => a.id - b.id);
}

export function lastId(messages: ChatMessage[]): number {
  return messages.at(-1)?.id ?? 0;
}

/** Messages from the rider that the driver has not opened yet. */
export function unreadCount(messages: ChatMessage[], readUpTo: number): number {
  return messages.filter((m) => m.from === 'RIDER' && m.id > readUpTo).length;
}

/** Messages the driver sends with one tap, while the rider still waits for them. */
export function quickReplies(passenger: Passenger): string[] {
  if (passenger.status !== 'CONFIRMED') {
    return [];
  }
  return passenger.arrived_at
    ? ['I have arrived', 'Where are you?']
    : ['I am on my way', '5 more minutes', 'Where are you?'];
}
