import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View
} from 'react-native';
import { AppTextInput as TextInput } from '../../components/AppTextInput';
import { AppText as Text } from '../../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useStatusBar } from '../../hooks/useStatusBar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getCommunityMessages,
  getPersonalMessages,
  sendCommunityMessage,
  sendPersonalMessage,
} from '../../services/api';
import { subscribeToForegroundChatMessages } from '../../services/fcm';

const PRIMARY_GREEN = '#54AE44';

const BackIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const SendIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path d="M21.8 2.2 14.7 21a.8.8 0 0 1-1.5 0l-3.1-7.1-7.1-3.1a.8.8 0 0 1 0-1.5l18.8-7.1a.8.8 0 0 1 1 1ZM10.1 13.9l5-5" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const ChatBubbleIcon = () => (
  <Svg width={34} height={34} viewBox="0 0 24 24" fill="none">
    <Path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.8-3.6A7.5 7.5 0 1 1 20 11.5Z" stroke={PRIMARY_GREEN} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M8.5 11.5h.01m3.49 0h.01m3.49 0h.01" stroke={PRIMARY_GREEN} strokeWidth={2.2} strokeLinecap="round" />
  </Svg>
);

const formatMessageTime = value => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const CommunityChatScreen = ({ navigation, route }) => {
  useStatusBar('dark-content', '#F5F9F3');
  const { chat } = route.params || {};
  const isPersonalChat = chat?.type === 'personal';
  const canSendCommunityMessage = isPersonalChat || (
    chat?.isMember &&
    (chat?.chatAccess !== 'admin_only' || chat?.isCreator)
  );
  const [chatStatus, setChatStatus] = useState(isPersonalChat ? 'new' : 'active');
  const [requestNotice, setRequestNotice] = useState('');
  const canSendMessage = canSendCommunityMessage &&
    !(isPersonalChat && ['request_pending', 'request_received'].includes(chatStatus));
  const [messageText, setMessageText] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const pendingMessageRequest = useRef(null);

  const loadMessages = useCallback(async (showLoading = true) => {
    if (!chat?.id && !(isPersonalChat && chat?.userId)) {
      setError('Chat information is unavailable.');
      if (showLoading) setLoading(false);
      return;
    }
    if (showLoading) setLoading(true);
    setError('');
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) throw new Error('Sign in to view this chat.');
      const response = isPersonalChat
        ? await getPersonalMessages(token, chat.userId)
        : await getCommunityMessages(token, chat.id);
      const nextMessages = isPersonalChat
        ? response?.data?.messages
        : response?.data;
      if (!Array.isArray(nextMessages)) {
        throw new Error('The server returned invalid chat messages.');
      }
      if (isPersonalChat) setChatStatus(response.data.chatStatus || 'new');
      const visibleMessages = isPersonalChat && nextMessages.length === 0 && response.data.pendingRequestMessage
        ? [response.data.pendingRequestMessage]
        : nextMessages;
      setMessages(visibleMessages.map(message => ({
        ...message,
        time: formatMessageTime(message.createdAt),
      })));
    } catch (loadError) {
      setError(loadError.message || 'Unable to load messages.');
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [chat?.id, chat?.userId, isPersonalChat]);

  useFocusEffect(useCallback(() => {
    loadMessages();
  }, [loadMessages]));

  useEffect(() => subscribeToForegroundChatMessages(remoteMessage => {
    const data = remoteMessage?.data || {};
    const matchesChat = isPersonalChat
      ? data.chatType === 'personal' &&
        String(data.userId || data.senderId) === String(chat?.userId)
      : data.chatType === 'community' &&
        String(data.communityId) === String(chat?.id);
    if (matchesChat) loadMessages(false);
  }), [chat?.id, chat?.userId, isPersonalChat, loadMessages]);

  const sendMessage = async () => {
    const cleanMessage = messageText.trim();
    if (!cleanMessage || sending) return;
    setSending(true);
    setError('');
    try {
      if (pendingMessageRequest.current?.text !== cleanMessage) {
        pendingMessageRequest.current = {
          text: cleanMessage,
          id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`,
        };
      }
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) throw new Error('Sign in to send messages.');
      const { id: clientMessageId } = pendingMessageRequest.current;
      const response = isPersonalChat
        ? await sendPersonalMessage(token, chat.userId, cleanMessage, clientMessageId)
        : await sendCommunityMessage(token, chat.id, cleanMessage, clientMessageId);
      const sentMessage = response?.data;
      if (isPersonalChat && sentMessage?.requestPending) {
        setChatStatus('request_pending');
        setRequestNotice('Chat request sent. You can continue messaging after they accept.');
        setMessageText('');
        pendingMessageRequest.current = null;
        return;
      }
      if (!sentMessage?.id) throw new Error('The server did not confirm the message.');
      setMessages(previous => [...previous, {
        ...sentMessage,
        time: formatMessageTime(sentMessage.createdAt),
      }]);
      setMessageText('');
      pendingMessageRequest.current = null;
    } catch (sendError) {
      setError(sendError.message || 'Unable to send the message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F9F3" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}>
        <LinearGradient
          colors={['#2F7747', '#56A85A']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            activeOpacity={0.7}>
            <BackIcon />
          </TouchableOpacity>
          {isPersonalChat ? (
            <>
              {chat?.avatar ? (
                <Image source={{ uri: chat.avatar }} style={styles.headerAvatar} />
              ) : (
                <View style={styles.headerAvatarFallback}>
                  <Text style={styles.headerAvatarInitial}>
                    {(chat?.name || 'P').trim().charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={styles.headerCopy}>
                <Text style={styles.headerName} numberOfLines={1}>
                  {chat?.name || 'Personal chat'}
                </Text>
                <Text style={styles.headerStatus}>
                  {chat?.username ? `@${chat.username}` : 'Personal conversation'}
                </Text>
              </View>
              <View style={styles.chatTypePill}>
                <Text style={styles.chatTypePillText}>PERSONAL</Text>
              </View>
            </>
          ) : (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Open community details"
              style={styles.communityHeaderButton}
              onPress={() => navigation.navigate('CommunityChatDetails', {
                community: {
                  id: chat?.id,
                  name: chat?.name,
                  image: chat?.avatar,
                  members: chat?.members,
                },
              })}
              activeOpacity={0.75}>
              {chat?.avatar ? (
                <Image source={{ uri: chat.avatar }} style={styles.headerAvatar} />
              ) : (
                <View style={styles.headerAvatarFallback}>
                  <Text style={styles.headerAvatarInitial}>
                    {(chat?.name || 'C').trim().charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={styles.headerCopy}>
                <Text style={styles.headerName} numberOfLines={1}>
                  {chat?.name || 'Community chat'}
                </Text>
                <Text style={styles.headerStatus}>Tap for community info</Text>
              </View>
              <View style={styles.chatTypePill}>
                <Text style={styles.chatTypePillText}>COMMUNITY</Text>
              </View>
            </TouchableOpacity>
          )}
        </LinearGradient>

        <ScrollView
          style={styles.messageScroll}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={false}>
          {messages.length ? (
            <View style={styles.dateDivider}>
              <View style={styles.dateDividerLine} />
              <View style={styles.datePill}><Text style={styles.dateText}>CONVERSATION</Text></View>
              <View style={styles.dateDividerLine} />
            </View>
          ) : null}
          {loading ? (
            <View style={styles.stateCard}>
              <Text style={styles.chatNotice}>Loading conversation…</Text>
            </View>
          ) : null}
          {error ? (
            <TouchableOpacity style={styles.errorCard} onPress={loadMessages} activeOpacity={0.85}>
              <Text style={styles.errorCardTitle}>Couldn't load this conversation</Text>
              <Text style={styles.chatError}>{error}</Text>
              <Text style={styles.retryText}>Tap to try again</Text>
            </TouchableOpacity>
          ) : null}
          {!loading && !error && messages.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyStateIcon}><ChatBubbleIcon /></View>
              <Text style={styles.emptyStateTitle}>A fresh page</Text>
              <Text style={styles.chatNotice}>
                {isPersonalChat
                  ? `Say hello to ${chat?.name || 'your new contact'} and start your conversation.`
                  : 'Start a conversation with your community.'}
              </Text>
            </View>
          ) : null}
          {messages.map((message, index) => {
            const isAdminMessage = message.senderRole === 'admin'
              || message.senderName?.toLowerCase() === 'bookbazar admin';
            return (
              <View key={message.id} style={[styles.messageRow, message.mine && styles.messageRowMine]}>
                <View style={[
                  styles.messageBubble,
                  message.mine ? styles.myBubble : styles.theirBubble,
                  isAdminMessage && styles.adminBubble,
                ]}>
                  {isAdminMessage ? (
                    <Text style={styles.adminMessageBadge}>IMPORTANT · BOOKBAZAR ADMIN</Text>
                  ) : null}
                  <Text style={[
                    styles.messageText,
                    message.mine && styles.myMessageText,
                    isAdminMessage && styles.adminMessageText,
                  ]}>{message.text}</Text>
                  {!message.mine && (message.senderName || isAdminMessage) ? (
                    <Text style={[styles.messageSender, isAdminMessage && styles.adminMessageSender]}>
                      {isAdminMessage ? 'BookBazar Admin' : message.senderName}
                    </Text>
                  ) : null}
                  <View style={styles.messageFooter}>
                    <Text style={[
                      styles.messageTime,
                      message.mine && styles.myMessageTime,
                      isAdminMessage && styles.adminMessageTime,
                    ]}>{message.time}</Text>
                    {message.mine && index === messages.length - 1 ? (
                      <Text style={styles.readReceipt}>✓</Text>
                    ) : null}
                  </View>
                </View>
              </View>
            );
          })}
        </ScrollView>

        {canSendMessage ? (
        <View style={styles.composerBar}>
          <View style={styles.composerField}>
            <TextInput
              style={styles.composerInput}
              placeholder={isPersonalChat ? 'Message...' : 'Message your community...'}
              placeholderTextColor="#89958B"
              value={messageText}
              onChangeText={setMessageText}
              onSubmitEditing={sendMessage}
              returnKeyType="send"
              multiline
              maxLength={2000}
            />
          </View>
          <TouchableOpacity
            style={[styles.sendButton, (!messageText.trim() || sending) && styles.sendButtonDisabled]}
            onPress={sendMessage}
            disabled={!messageText.trim() || sending}
            accessibilityRole="button"
            accessibilityLabel={sending ? 'Sending message' : 'Send message'}
            activeOpacity={0.8}>
            <SendIcon />
          </TouchableOpacity>
        </View>
        ) : (
          <View style={styles.readOnlyNotice}>
            <Text style={styles.readOnlyNoticeText}>
              {isPersonalChat
                ? chatStatus === 'request_pending'
                  ? requestNotice || 'Chat request sent. Waiting for their response.'
                  : 'Accept this chat request from Community notifications to reply.'
                : !chat?.isMember
                ? 'Join this community to send messages.'
                : chat?.chatAccess === 'admin_only'
                ? 'Only the community admin can send messages.'
                : 'Messages are read-only.'}
            </Text>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7F3' },
  flex: { flex: 1 },
  header: {
    minHeight: 88,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#234E32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 5,
  },
  backButton: { width: 40, height: 42, alignItems: 'center', justifyContent: 'center', marginRight: 5 },
  headerAvatar: { width: 50, height: 50, borderRadius: 25, borderWidth: 2, borderColor: 'rgba(255,255,255,0.85)' },
  headerAvatarFallback: { width: 50, height: 50, borderRadius: 25, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.8)', backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  communityHeaderButton: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  headerAvatarInitial: { color: '#FFFFFF', fontSize: 20, fontWeight: '700' },
  headerCopy: { flex: 1, marginLeft: 12, marginRight: 8 },
  headerName: { color: '#FFFFFF', fontSize: 17, fontWeight: '800', letterSpacing: 0.1 },
  headerStatus: { color: 'rgba(255,255,255,0.82)', fontSize: 12, marginTop: 4, fontWeight: '500' },
  chatTypePill: { backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 6 },
  chatTypePillText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800', letterSpacing: 0.7 },
  messageScroll: { flex: 1, backgroundColor: '#F5F7F3' },
  messageList: { flexGrow: 1, paddingHorizontal: 18, paddingTop: 22, paddingBottom: 30 },
  dateDivider: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 22 },
  dateDividerLine: { height: 1, backgroundColor: '#E0E8DE', flex: 1 },
  datePill: { alignSelf: 'center', backgroundColor: '#E8F0E5', borderRadius: 14, paddingHorizontal: 13, paddingVertical: 7 },
  dateText: { color: '#66806A', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30, paddingBottom: 32 },
  emptyStateIcon: { width: 76, height: 76, borderRadius: 26, backgroundColor: '#E8F2E5', alignItems: 'center', justifyContent: 'center', marginBottom: 18, transform: [{ rotate: '-5deg' }] },
  emptyStateTitle: { color: '#23352A', fontSize: 20, fontWeight: '800', letterSpacing: 0.1, marginBottom: 7 },
  chatNotice: { alignSelf: 'center', color: '#7B897D', fontSize: 13, lineHeight: 20, marginVertical: 8, textAlign: 'center' },
  errorCard: { backgroundColor: '#FFF7F6', borderWidth: 1, borderColor: '#F4D5D1', borderRadius: 16, padding: 16, marginTop: 12, alignItems: 'center' },
  errorCardTitle: { color: '#9F332A', fontSize: 14, fontWeight: '700' },
  retryText: { color: '#2F7747', fontSize: 12, fontWeight: '700', marginTop: 4 },
  chatError: { color: '#A3453E', fontSize: 12, marginTop: 5, textAlign: 'center' },
  messageRow: { alignItems: 'flex-start', marginBottom: 14 },
  messageRowMine: { alignItems: 'flex-end' },
  messageBubble: { maxWidth: '84%', minWidth: 104, paddingHorizontal: 15, paddingTop: 12, paddingBottom: 9, borderRadius: 20 },
  theirBubble: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 6, borderWidth: 1, borderColor: '#E9EEE7', shadowColor: '#344A38', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.06, shadowRadius: 7, elevation: 2 },
  myBubble: { backgroundColor: '#3F914D', borderTopRightRadius: 6, shadowColor: '#347342', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.17, shadowRadius: 6, elevation: 2 },
  adminBubble: { backgroundColor: '#FFF6E8', borderWidth: 1.5, borderColor: '#E8AA4B', shadowColor: '#A75B10', shadowOpacity: 0.14 },
  adminMessageBadge: { alignSelf: 'flex-start', color: '#FFFFFF', backgroundColor: '#A95512', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 5, fontSize: 8, fontWeight: '900', letterSpacing: 0.55, marginBottom: 8, overflow: 'hidden' },
  adminMessageSender: { color: '#8A470E', fontWeight: '800' },
  adminMessageText: { color: '#39230F' },
  adminMessageTime: { color: '#8A6B4D' },
  messageText: { color: '#25332A', fontSize: 14, lineHeight: 21 },
  myMessageText: { color: '#FFFFFF' },
  messageTime: { color: '#94A197', fontSize: 9, marginTop: 5 },
  messageFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 1 },
  messageSender: { color: '#4D7855', fontSize: 10, fontWeight: '700', marginTop: 5 },
  myMessageTime: { color: 'rgba(255,255,255,0.72)' },
  readReceipt: { color: '#D2F1D3', fontSize: 11, fontWeight: '800' },
  composerBar: { backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E8EEE6', paddingHorizontal: 14, paddingTop: 11, paddingBottom: Platform.OS === 'ios' ? 12 : 16, flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  composerField: { flex: 1, minHeight: 48, maxHeight: 120, borderRadius: 24, backgroundColor: '#F3F6F1', borderWidth: 1, borderColor: '#E6ECE3', justifyContent: 'center', paddingHorizontal: 16 },
  composerInput: { minHeight: 46, maxHeight: 112, color: '#23352A', fontSize: 14, paddingVertical: 11, textAlignVertical: 'center' },
  sendButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#3F914D', alignItems: 'center', justifyContent: 'center', shadowColor: '#347342', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 6, elevation: 3 },
  sendButtonDisabled: { backgroundColor: '#B9CDBA', shadowOpacity: 0 },
  readOnlyNotice: { backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E8EEE6', paddingHorizontal: 18, paddingVertical: 18 },
  readOnlyNoticeText: { color: '#647568', fontSize: 13, textAlign: 'center' },
});

export default CommunityChatScreen;
