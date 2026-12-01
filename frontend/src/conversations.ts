export type Conversation = {
  id: string;
  title: string;
  members: { id: string; name: string }[];
  group: boolean;
  last_message: string | null;
  updated_at: string;
};

export type MessageEntry = {
  search?: string;
  conversationId?: string;
  mode?: "direct" | "group" | "channel";
};

export function conversationName(conversation: Conversation, userId: string) {
  return (
    (conversation.group
      ? conversation.title
      : conversation.members.find((member) => member.id !== userId)?.name) ||
    conversation.title ||
    "Cuộc trò chuyện"
  );
}
