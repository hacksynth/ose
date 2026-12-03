'use client';

import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { continueAIChat, type AIChatClientMessage } from '@/lib/ai-chat-client';

export function ContinueAIChatButton({
  title,
  messages,
}: {
  title: string;
  messages: AIChatClientMessage[];
}) {
  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      onClick={() => continueAIChat(title, messages)}
    >
      <MessageCircle className="h-3.5 w-3.5" />
      继续对话
    </Button>
  );
}
