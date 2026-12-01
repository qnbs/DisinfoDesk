import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { injectChatContext } from '../store/slices/uiSlice';
import type { Message } from '../types';

/** Opens the chat with a question. A conversation about something else would be lost, so it asks first. */
export function useAskInChat(): (contextId: string, question: string) => void {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { messages, activeContextId } = useAppSelector((state) => state.ui.chat);

  return (contextId, initialMessage) => {
    const losesConversation = activeContextId !== contextId && messages.some(({ role }: Message) => role === 'user');
    if (losesConversation && !window.confirm(t('chat.replaceConfirm'))) return;
    dispatch(injectChatContext({ contextId, initialMessage }));
    navigate('/chat');
  };
}
