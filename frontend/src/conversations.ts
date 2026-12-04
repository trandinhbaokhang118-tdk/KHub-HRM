export type Conversation = {
  id: string;
  title: string;
  members: { id: string; name: string }[];
  group: boolean;
  last_message: string | null;
  updated_at: string;
  created_at?: string;
  creator_name?: string;
  branch_id?: string;
  created_by?: string;
  privacy?: "private" | "public";
  avatar_url?: string | null;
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
