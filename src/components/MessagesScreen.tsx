import React, { useEffect, useState } from 'react';
import { ArrowLeft, Ban, Flag, Loader2, Plus, Send, X } from 'lucide-react';
import { Author, ChatThread, ReportDraftTarget } from '../types/zynq';
import { UserAvatar } from './OrbitMark';

interface MessagesScreenProps {
  currentUserId: string;
  chats: ChatThread[];
  people: Author[];
  activeChatId: string | null;
  phoneVerified?: boolean;
  phoneNumber?: string;
  onSelectChat: (chatId: string) => void;
  onSendMessage: (chatId: string, recipientUid: string, text: string) => Promise<void> | void;
  onMarkChatRead: (chatId: string) => void;
  onStartConversation: (targetUid: string) => Promise<void>;
  onSelectAuthor: (authorId: string) => void;
  onReportChat?: (target: ReportDraftTarget) => void;
  onBlockUser?: (uid: string, handle: string) => void;
  onOpenPhoneVerification: () => void;
  onBackToFeed: () => void;
}

export const MessagesScreen: React.FC<MessagesScreenProps> = ({
  currentUserId,
  chats,
  people,
  activeChatId,
  phoneVerified = false,
  phoneNumber = '',
  onSelectChat,
  onSendMessage,
  onMarkChatRead,
  onStartConversation,
  onSelectAuthor,
  onReportChat,
  onBlockUser,
  onOpenPhoneVerification,
  onBackToFeed,
}) => {
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(activeChatId));
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [startingUid, setStartingUid] = useState<string | null>(null);

  const activeChat = chats.find((c) => c.id === activeChatId) ?? chats[0];

  useEffect(() => {
    if (activeChatId) {
      setMobileShowThread(true);
    }
    setSendError(null);
  }, [activeChatId]);

  const handleOpenThread = (chatId: string) => {
    onSelectChat(chatId);
    setMobileShowThread(true);
    onMarkChatRead(chatId);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneVerified) {
      onOpenPhoneVerification();
      return;
    }
    if (!activeChat || !draft.trim() || sending) return;
    setSending(true);
    setSendError(null);
    try {
      await onSendMessage(activeChat.id, activeChat.contact.id, draft.trim());
      setDraft('');
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  const otherUsers = people.filter((p) => p.id !== currentUserId);

  return (
    <section
      aria-label="Messages"
      className="grid grid-cols-1 md:grid-cols-[310px_1fr] h-[calc(100dvh-var(--mobile-header-h)-var(--mobile-nav-h))] lg:h-[100dvh] lg:border-r lg:border-[#262626] overflow-hidden"
    >
      {/* Chat List */}
      <div
        className={`min-h-0 border-b md:border-b-0 md:border-r border-[#262626] flex flex-col ${
          mobileShowThread ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="px-3 sm:px-4 py-2.5 border-b border-[#262626] flex items-center justify-between gap-2 shrink-0">
          <h2 className="text-[17px] font-heading font-bold text-[#F5F2EA]">
            Messages
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (!phoneVerified) {
                  onOpenPhoneVerification();
                  return;
                }
                setPickerOpen(true);
              }}
              aria-label="Start new conversation"
              className="min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg bg-[#141414] border border-[#262626] text-[12.5px] sm:text-[12px] font-medium text-[#F5F2EA] hover:border-[#FF6B35] inline-flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-[#FF6B35]" />
              New
            </button>
            <button
              type="button"
              onClick={onBackToFeed}
              className="min-h-[44px] sm:min-h-[34px] px-2.5 text-[12.5px] sm:text-[12px] text-[#A8A29E] hover:text-[#F5F2EA]"
            >
              Back
            </button>
          </div>
        </div>

        {!phoneVerified && (
          <div className="px-3 py-2.5 bg-[#1F1A17] border-b border-[#3A2B24] flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <div className="text-[12px] font-semibold text-[#FF6B35]">
                WhatsApp-Style Chat Verification Required
              </div>
              <div className="text-[11px] text-[#A8A29E] truncate">
                Verify your mobile number to chat and get live updates.
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenPhoneVerification}
              className="min-h-[36px] sm:min-h-[30px] px-3 py-1 rounded-lg bg-[#FF6B35] text-[#0A0A0A] text-[11.5px] font-semibold shrink-0"
            >
              Verify
            </button>
          </div>
        )}

        <div className="flex-1 min-h-0 divide-y divide-[#1E1E1E] overflow-y-auto">
          {chats.length > 0 ? (
            chats.map((chat) => {
              const lastMsg = chat.messages[chat.messages.length - 1];
              const preview = lastMsg?.text || chat.lastMessagePreview || 'No messages yet';
              const isSelected = activeChat?.id === chat.id;
              return (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => handleOpenThread(chat.id)}
                  className={`w-full min-h-[64px] text-left px-3 sm:px-4 py-3 flex items-center gap-3 transition-colors ${
                    isSelected
                      ? 'bg-[#141414] border-r-2 border-r-[#FF6B35]'
                      : 'hover:bg-[#111111]'
                  }`}
                >
                  <UserAvatar
                    name={chat.contact.name}
                    initials={chat.contact.initials}
                    avatarUrl={chat.contact.avatarUrl}
                    size="md"
                    online={chat.online}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 min-w-0">
                        <span className="text-[13.5px] font-semibold text-[#F5F2EA] truncate">
                          {chat.contact.name}
                        </span>
                        <span className="text-[12px] text-[#A8A29E] truncate">
                          @{chat.contact.handle}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#A8A29E] tabular-nums shrink-0">
                        {chat.lastTime}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <span className="text-[12.5px] text-[#A8A29E] truncate">
                        {preview}
                      </span>
                      {chat.unreadCount > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF6B35] text-[#0A0A0A] text-[10px] font-semibold flex items-center justify-center tabular-nums shrink-0">
                          {chat.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          ) : (
            <div className="px-4 py-10 text-center space-y-2.5">
              <p className="text-[13.5px] font-heading font-medium text-[#F5F2EA]">
                No conversations yet
              </p>
              <p className="text-[12px] text-[#A8A29E]">
                Start a real-time chat with someone in Orbit.
              </p>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-[#FF6B35] text-[#0A0A0A] text-[13px] font-semibold"
              >
                New message
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Active Chat Thread */}
      <div
        className={`min-h-0 flex-col justify-between bg-[#0A0A0A] ${
          mobileShowThread ? 'flex' : 'hidden md:flex'
        }`}
      >
        {activeChat ? (
          <>
            <div className="px-3 sm:px-4 py-2 border-b border-[#262626] flex items-center justify-between gap-2 bg-[#0A0A0A]/95 backdrop-blur-md shrink-0">
              <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  aria-label="Back to chat list"
                  className="md:hidden w-11 h-11 -ml-1.5 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA] shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectAuthor(activeChat.contact.id)}
                  className="min-h-[44px] flex items-center gap-2.5 sm:gap-3 min-w-0 text-left"
                >
                  <UserAvatar
                    name={activeChat.contact.name}
                    initials={activeChat.contact.initials}
                    avatarUrl={activeChat.contact.avatarUrl}
                    size="sm"
                    online={activeChat.online}
                  />
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-[#F5F2EA] truncate hover:underline">
                      {activeChat.contact.name}
                    </div>
                    <div className="text-[11.5px] sm:text-[12px] text-[#A8A29E] truncate">
                      @{activeChat.contact.handle} ·{' '}
                      {activeChat.online ? 'Active now' : 'Offline'}
                    </div>
                  </div>
                </button>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {onReportChat && (
                  <button
                    type="button"
                    onClick={() =>
                      onReportChat({
                        targetType: 'message',
                        targetId: activeChat.id,
                        targetAuthorId: activeChat.contact.id,
                        previewLabel: `Conversation with @${activeChat.contact.handle}`,
                      })
                    }
                    aria-label="Report conversation"
                    title="Report conversation"
                    className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA] hover:bg-[#141414]"
                  >
                    <Flag className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                  </button>
                )}
                {onBlockUser && (
                  <button
                    type="button"
                    onClick={() =>
                      onBlockUser(activeChat.contact.id, activeChat.contact.handle)
                    }
                    aria-label="Block user"
                    title="Block user"
                    className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#B45349] hover:bg-[#141414]"
                  >
                    <Ban className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 min-h-0 p-3 sm:p-4 space-y-3 overflow-y-auto">
              {activeChat.messages.length > 0 ? (
                activeChat.messages.map((msg) => {
                  const isMe = msg.senderId === currentUserId;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] sm:max-w-[78%] px-3.5 py-2.5 rounded-2xl text-[14px] sm:text-[13.5px] leading-relaxed break-words [overflow-wrap:anywhere] ${
                          isMe
                            ? 'bg-[#FF6B35] text-[#0A0A0A] font-medium rounded-br-sm'
                            : 'bg-[#141414] border border-[#262626] text-[#F5F2EA] rounded-bl-sm'
                        }`}
                      >
                        {msg.text}
                      </div>
                      <span className="mt-1 text-[10.5px] text-[#78716C] tabular-nums px-1">
                        {msg.time}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="h-full flex items-center justify-center text-[13px] text-[#A8A29E] text-center">
                  Say hello to @{activeChat.contact.handle}.
                </div>
              )}
            </div>

            {sendError && (
              <p className="px-4 pb-1 text-[11.5px] text-[#B45349] shrink-0 break-words">
                {sendError}
              </p>
            )}

            <form
              onSubmit={handleSend}
              className="p-2.5 sm:p-3 border-t border-[#262626] flex items-center gap-2 bg-[#0A0A0A] shrink-0"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Start a new message"
                className="flex-1 min-w-0 min-h-[44px] h-11 sm:h-10 px-4 rounded-full bg-[#141414] border border-[#262626] text-[16px] sm:text-[13px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#FF6B35]"
              />
              <button
                type="submit"
                disabled={!draft.trim() || sending}
                aria-label="Send message"
                className="h-11 w-11 sm:h-10 sm:w-10 rounded-full bg-[#FF6B35] text-[#0A0A0A] flex items-center justify-center disabled:opacity-40 hover:bg-[#ff7c4d] transition-colors shrink-0"
              >
                {sending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
            <p className="text-[13.5px] text-[#F5F2EA] font-medium">
              Select a conversation or start a new one
            </p>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[#141414] border border-[#262626] text-[13px] sm:text-[12px] text-[#D6C7B2] hover:border-[#FF6B35]"
            >
              Browse people in Orbit
            </button>
          </div>
        )}
      </div>

      {/* New Message People Picker Modal */}
      {pickerOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-[#141414] border border-[#262626] rounded-t-2xl sm:rounded-xl overflow-hidden max-h-[85dvh] flex flex-col pb-safe sm:pb-0">
            <div className="px-4 py-3 border-b border-[#222222] flex items-center justify-between shrink-0">
              <h3 className="text-[15px] font-heading font-semibold text-[#F5F2EA]">
                New message
              </h3>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Close new message picker"
                className="w-11 h-11 -mr-2 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto divide-y divide-[#202020]">
              {otherUsers.length > 0 ? (
                otherUsers.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    disabled={startingUid === person.id}
                    onClick={async () => {
                      setStartingUid(person.id);
                      try {
                        await onStartConversation(person.id);
                        setPickerOpen(false);
                        setMobileShowThread(true);
                      } finally {
                        setStartingUid(null);
                      }
                    }}
                    className="w-full min-h-[56px] text-left px-4 py-3 hover:bg-[#191919] flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar
                        name={person.name}
                        initials={person.initials}
                        avatarUrl={person.avatarUrl}
                        size="sm"
                        online={person.isOnline}
                      />
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-semibold text-[#F5F2EA] truncate">
                          {person.name}
                        </div>
                        <div className="text-[11.5px] text-[#A8A29E] truncate">
                          @{person.handle}
                        </div>
                      </div>
                    </div>
                    {startingUid === person.id && (
                      <Loader2 className="w-4 h-4 animate-spin text-[#FF6B35] shrink-0" />
                    )}
                  </button>
                ))
              ) : (
                <div className="p-6 text-center text-[13px] text-[#A8A29E]">
                  No other users registered yet. Create a second test account to test real-time chat!
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
