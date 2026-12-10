import React, { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { AppText as Text } from '../components/AppText';
import {
  createSupportTicket,
  getSupportTicketMessages,
  getSupportTickets,
  sendSupportTicketMessage,
} from '../services/api';

const PRIMARY_GREEN = '#54AE44';

const supportTopics = [
  {
    label: 'I can’t log in',
    keywords: ['login', 'log in', 'sign in', 'signin'],
    response: 'Try checking that your email or mobile number and password are correct. If you forgot your password, open your profile menu and tap Reset next to Password & Security.',
  },
  {
    label: 'I have a password issue',
    keywords: ['password', 'reset password'],
    response: 'You can reset your password from the Password & Security section in your profile. Tap Reset and follow the verification steps.',
  },
  {
    label: 'There’s a problem with my order',
    keywords: ['order', 'delivery', 'shipping'],
    response: 'Open My Shopping to check your order status and details. Keep your order information handy if you request a support chat.',
  },
  {
    label: 'I need help with a payment',
    keywords: ['payment', 'paid', 'charged', 'billing', 'refund'],
    response: 'Check My Shopping for the latest order and payment status. If a payment was deducted but your order is missing, our support team can help investigate.',
  },
  {
    label: 'I have a subscription issue',
    keywords: ['subscription', 'subscribe', 'membership', 'plan'],
    response: 'Open Subscribe Now from your profile to review the available plans. For a charge or access issue, our support team can help review your subscription.',
  },
  {
    label: 'I can’t open or read a book',
    keywords: ['book', 'read', 'reading', 'open', 'ebook'],
    response: 'Please close and reopen the book, and check that your app is up to date. If the issue continues, tell our support team the book title and what happens when you open it.',
  },
  {
    label: 'Something else',
    response: 'Tell us briefly what is going wrong, and our support team can help you with the next steps.',
  },
];

const initialMessages = [
  {
    id: 'welcome',
    sender: 'support',
    text: 'Hi there! 👋 Welcome to BookBazar support. Choose the problem you need help with and I’ll guide you.',
    time: 'Now',
  },
];

const HelpSupportScreen = ({ navigation }) => {
  const [messages, setMessages] = useState(initialMessages);
  const [messageDraft, setMessageDraft] = useState('');
  const [flowStep, setFlowStep] = useState('topics');
  const [ticketId, setTicketId] = useState('');
  const [currentIssue, setCurrentIssue] = useState(null);
  const [submittingTicket, setSubmittingTicket] = useState(false);
  const [supportView, setSupportView] = useState('assistant');
  const [supportTickets, setSupportTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [ticketMessages, setTicketMessages] = useState([]);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [conversationLoading, setConversationLoading] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);
  const [replyDraft, setReplyDraft] = useState('');
  const [supportError, setSupportError] = useState('');
  const scrollViewRef = useRef(null);
  const sendingReplyRef = useRef(false);
  const selectedTicketId = selectedTicket?.id;

  const fetchCustomerTickets = useCallback(async (silent = false) => {
    try {
      if (!silent) setTicketsLoading(true);
      setSupportError('');
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) throw new Error('Please sign in to view your support tickets.');
      const response = await getSupportTickets(token);
      if (!response?.success || !Array.isArray(response.data)) {
        throw new Error(response?.message || 'Unable to load your support tickets.');
      }
      setSupportTickets(response.data);
    } catch (error) {
      if (!silent) setSupportError(error?.message || 'Unable to load your support tickets.');
    } finally {
      if (!silent) setTicketsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (supportView !== 'tickets') return undefined;
    fetchCustomerTickets();
    const interval = setInterval(() => fetchCustomerTickets(true), 5000);
    return () => clearInterval(interval);
  }, [supportView, fetchCustomerTickets]);

  useEffect(() => {
    if (supportView !== 'conversation' || !selectedTicketId) return undefined;
    let active = true;
    let inFlight = false;
    const loadConversation = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const token = await AsyncStorage.getItem('@bookbazar/auth-token');
        if (!token) throw new Error('Please sign in to view this conversation.');
        const response = await getSupportTicketMessages(token, selectedTicketId);
        if (!response?.success || !response.data) {
          throw new Error(response?.message || 'Unable to load this conversation.');
        }
        if (!active) return;
        if (response.data.ticket) {
          setSelectedTicket(previous => ({ ...previous, ...response.data.ticket }));
        }
        setTicketMessages(Array.isArray(response.data.messages) ? response.data.messages : []);
        setSupportTickets(previous => previous.map(ticket => (
          ticket.id === selectedTicketId
            ? { ...ticket, ...response.data.ticket }
            : ticket
        )));
        setSupportError('');
      } catch (error) {
        if (active) setSupportError(error?.message || 'Unable to load this conversation.');
      } finally {
        inFlight = false;
        if (active) setConversationLoading(false);
      }
    };
    setConversationLoading(true);
    loadConversation();
    const interval = setInterval(loadConversation, 5000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [supportView, selectedTicketId]);

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages, ticketMessages]);

  const openConversation = ticket => {
    setSelectedTicket(ticket);
    setTicketMessages([]);
    setSupportError('');
    setConversationLoading(true);
    setSupportView('conversation');
  };

  const sendTicketReply = async () => {
    const text = replyDraft.trim();
    if (!text || sendingReplyRef.current || selectedTicket?.status !== 'In Progress') return;
    sendingReplyRef.current = true;
    setSendingReply(true);
    setSupportError('');
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) throw new Error('Please sign in before replying.');
      const response = await sendSupportTicketMessage(token, selectedTicketId, text);
      if (!response?.success || !response.data) {
        throw new Error(response?.message || 'Unable to send your reply.');
      }
      setTicketMessages(previous => [...previous, response.data]);
      setReplyDraft('');
    } catch (error) {
      setSupportError(error?.message || 'Unable to send your reply.');
    } finally {
      sendingReplyRef.current = false;
      setSendingReply(false);
    }
  };

  const addMessage = message => {
    setMessages(previousMessages => [...previousMessages, message]);
  };

  const sendMessage = text => {
    const question = text.trim();
    if (!question || flowStep !== 'topics') return;

    const normalizedQuestion = question.toLowerCase();
    const matchedTopic = supportTopics.find(topic =>
      topic.keywords?.some(keyword => normalizedQuestion.includes(keyword))
    ) || supportTopics[supportTopics.length - 1];
    setCurrentIssue({
      subject: matchedTopic.label,
      category: matchedTopic.label,
      message: question,
    });
    const timestamp = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

    addMessage({ id: `${Date.now()}-question`, sender: 'user', text: question, time: timestamp });
    addMessage({
      id: `${Date.now()}-answer`,
      sender: 'support',
      text: `${matchedTopic.response}\n\nWe’ll work with you to get this resolved. Would you like to request a live chat with our support team?`,
      time: timestamp,
      kind: 'live-support-choice',
    });
    setFlowStep('live-choice');
    setMessageDraft('');
  };

  const chooseTopic = topic => sendMessage(topic.label);

  const chooseLiveSupport = async wantsLiveSupport => {
    if (flowStep !== 'live-choice' || submittingTicket) return;
    const timestamp = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    addMessage({
      id: `${Date.now()}-choice`,
      sender: 'user',
      text: wantsLiveSupport ? 'Yes, I need to chat with support' : 'No, thank you',
      time: timestamp,
    });

    if (!wantsLiveSupport) {
      addMessage({
        id: `${Date.now()}-closed`,
        sender: 'support',
        text: 'No problem. I hope that helps! You can choose another issue below if you need anything else.',
        time: timestamp,
      });
      setFlowStep('topics');
      return;
    }

    setSubmittingTicket(true);
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) throw new Error('Please sign in before submitting a support request.');
      if (!currentIssue) throw new Error('Your support request details are missing. Please try again.');
      const response = await createSupportTicket(token, {
        ...currentIssue,
        priority: 'Medium',
      });
      const createdTicket = response?.data || response;
      if (!createdTicket?.ticketId) {
        throw new Error('The server did not return a support ticket number.');
      }

      setTicketId(createdTicket.ticketId);
      setSupportTickets(previous => [{
        id: createdTicket.id,
        ticketId: createdTicket.ticketId,
        subject: currentIssue.subject,
        message: currentIssue.message,
        status: 'Open',
        createdAt: new Date().toISOString(),
      }, ...previous.filter(ticket => ticket.id !== createdTicket.id)]);
      addMessage({
        id: `${Date.now()}-ticket`,
        sender: 'support',
        text: 'Your support request was sent. An admin must accept it before live chat can begin.',
        time: timestamp,
        kind: 'ticket',
        ticketId: createdTicket.ticketId,
      });
      setFlowStep('ticket-pending');
    } catch (error) {
      addMessage({
        id: `${Date.now()}-ticket-error`,
        sender: 'support',
        text: error?.message || 'Unable to send your support request. Please try again.',
        time: timestamp,
      });
      setFlowStep('topics');
    } finally {
      setSubmittingTicket(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Go back">
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path
                d="M15 18l-6-6 6-6"
                stroke="#1F3527"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </TouchableOpacity>
          <View style={styles.headerTitleGroup}>
            <Text style={styles.headerTitle}>Help &amp; Support</Text>
            <View style={styles.onlineStatus}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineText}>
                {supportView === 'assistant' ? 'BookBazar assistant' : supportView === 'tickets' ? 'Your support requests' : 'Ticket conversation'}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.headerNavButton}
            onPress={() => {
              if (supportView === 'conversation') {
                setSupportView('tickets');
              } else {
                setSupportView(supportView === 'tickets' ? 'assistant' : 'tickets');
              }
              setSupportError('');
            }}
            activeOpacity={0.75}
            accessibilityRole="button">
            <Text style={styles.headerNavText}>
              {supportView === 'assistant' ? 'My tickets' : supportView === 'tickets' ? 'Assistant' : 'Tickets'}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          ref={scrollViewRef}
          style={styles.chatScroll}
          contentContainerStyle={styles.chatContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          {supportView === 'assistant' ? (
            <>
          <View style={styles.dateSeparator}>
            <View style={styles.separatorLine} />
            <Text style={styles.dateText}>TODAY</Text>
            <View style={styles.separatorLine} />
          </View>

          {messages.map(message => {
            const fromSupport = message.sender === 'support';
            return (
              <View
                key={message.id}
                style={[styles.messageGroup, fromSupport ? styles.supportGroup : styles.userGroup]}>
                {fromSupport && (
                  <View style={styles.botAvatar}>
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                      <Path
                        d="M4 13v-1a8 8 0 0116 0v1m-16 0v3a2 2 0 002 2h1v-6H6a2 2 0 00-2 2zm16 0v3a2 2 0 01-2 2h-1v-6h1a2 2 0 012 2zm-8 5h2"
                        stroke={PRIMARY_GREEN}
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </Svg>
                  </View>
                )}
                <View style={[styles.messageBody, fromSupport ? styles.supportBody : styles.userBody]}>
                  <View style={[styles.messageBubble, fromSupport ? styles.supportBubble : styles.userBubble]}>
                    <Text style={[styles.messageText, !fromSupport && styles.userMessageText]}>
                      {message.text}
                    </Text>
                    {message.kind === 'ticket' && (
                      <View style={styles.ticketCard}>
                        <Text style={styles.ticketLabel}>BOOKBAZAR TICKET</Text>
                        <Text selectable style={styles.ticketId}>{message.ticketId}</Text>
                        <View style={styles.ticketStatus}>
                          <View style={styles.pendingDot} />
                          <Text style={styles.ticketStatusText}>Request sent to support</Text>
                        </View>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.messageTime, !fromSupport && styles.userMessageTime]}>
                    {message.time}
                  </Text>
                  {message.kind === 'live-support-choice' && (
                    <View style={styles.choiceRow}>
                      <TouchableOpacity
                        style={styles.choiceYesButton}
                        onPress={() => chooseLiveSupport(true)}
                        disabled={submittingTicket}
                        activeOpacity={0.8}
                        accessibilityRole="button">
                        <Text style={styles.choiceYesText}>
                          {submittingTicket ? 'Sending request…' : 'Yes, chat with support'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.choiceNoButton}
                        onPress={() => chooseLiveSupport(false)}
                        activeOpacity={0.8}
                        accessibilityRole="button">
                        <Text style={styles.choiceNoText}>No</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            );
          })}

          {flowStep === 'topics' && (
            <View style={styles.topicSection}>
              <Text style={styles.topicHeading}>
                {messages.length === 1 ? 'WHAT DO YOU NEED HELP WITH?' : 'SELECT ANOTHER PROBLEM'}
              </Text>
              <View style={styles.topicList}>
                {supportTopics.map(topic => (
                  <TouchableOpacity
                    key={topic.label}
                    style={styles.topicButton}
                    onPress={() => chooseTopic(topic)}
                    activeOpacity={0.75}
                    accessibilityRole="button">
                    <Text style={styles.topicButtonText}>{topic.label}</Text>
                    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
                      <Path
                        d="M9 18l6-6-6-6"
                        stroke={PRIMARY_GREEN}
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </Svg>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {flowStep === 'ticket-pending' && (
            <View style={styles.pendingNotice}>
              <Text style={styles.pendingNoticeText}>
                Live chat will unlock only after an admin accepts ticket {ticketId}.
              </Text>
            </View>
          )}
          <Text style={styles.automationNote}>Automated support • Tickets are sent securely</Text>
            </>
          ) : supportView === 'tickets' ? (
            <View style={styles.ticketListScreen}>
              <Text style={styles.ticketListTitle}>My Support Tickets</Text>
              <Text style={styles.ticketListSubtitle}>Check replies and continue active conversations.</Text>
              {supportError ? <Text style={styles.supportErrorText}>{supportError}</Text> : null}
              {ticketsLoading && supportTickets.length === 0 ? (
                <Text style={styles.ticketListEmpty}>Loading your tickets…</Text>
              ) : supportTickets.length === 0 ? (
                <Text style={styles.ticketListEmpty}>You haven’t submitted any support requests yet.</Text>
              ) : supportTickets.map(ticket => (
                <TouchableOpacity
                  key={ticket.id}
                  style={styles.supportTicketRow}
                  onPress={() => openConversation(ticket)}
                  activeOpacity={0.75}
                  accessibilityRole="button">
                  <View style={styles.supportTicketRowTop}>
                    <Text style={styles.supportTicketId}>{ticket.ticketId}</Text>
                    <Text style={[styles.supportTicketStatus, styles[`status${String(ticket.status || 'Open').replace(/\s+/g, '')}`]]}>
                      {ticket.status === 'Open' ? 'Request' : ticket.status}
                    </Text>
                  </View>
                  <Text style={styles.supportTicketSubject}>{ticket.subject}</Text>
                  <Text style={styles.supportTicketDate}>
                    {ticket.createdAt ? new Date(ticket.createdAt).toLocaleDateString() : 'Date unavailable'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={styles.customerConversation}>
              <View style={styles.customerConversationHeader}>
                <Text style={styles.ticketListTitle}>{selectedTicket?.ticketId}</Text>
                <Text style={styles.supportTicketSubject}>{selectedTicket?.subject}</Text>
                <Text style={styles.supportTicketDate}>
                  Opened {selectedTicket?.createdAt ? new Date(selectedTicket.createdAt).toLocaleString() : 'date unavailable'}
                </Text>
                <Text style={styles.conversationStatus}>
                  Status: {selectedTicket?.status === 'Open' ? 'Request' : selectedTicket?.status}
                </Text>
              </View>
              {supportError ? <Text style={styles.supportErrorText}>{supportError}</Text> : null}
              <View style={styles.customerConversationMessages}>
                {conversationLoading && ticketMessages.length === 0 ? (
                  <Text style={styles.ticketListEmpty}>Loading conversation…</Text>
                ) : ticketMessages.length === 0 ? (
                  <Text style={styles.ticketListEmpty}>No messages in this conversation yet.</Text>
                ) : ticketMessages.map(message => {
                  const fromAdmin = message.senderRole === 'admin';
                  const createdAt = message.createdAt ? new Date(message.createdAt) : null;
                  return (
                    <View key={message.id} style={[styles.ticketChatMessage, fromAdmin ? styles.ticketChatAdmin : styles.ticketChatCustomer]}>
                      <View style={[styles.ticketChatBubble, fromAdmin ? styles.ticketChatAdminBubble : styles.ticketChatCustomerBubble]}>
                        <Text style={[styles.ticketChatSender, !fromAdmin && styles.ticketChatCustomerSender]}>
                          {fromAdmin ? 'BookBazar Support' : 'You'}
                        </Text>
                        <Text style={[styles.ticketChatText, !fromAdmin && styles.ticketChatCustomerText]}>{message.text}</Text>
                        <Text style={[styles.ticketChatTime, !fromAdmin && styles.ticketChatCustomerTime]}>
                          {createdAt && !Number.isNaN(createdAt.getTime())
                            ? createdAt.toLocaleString()
                            : ''}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
              {selectedTicket?.status !== 'In Progress' && (
                <Text style={styles.conversationReadOnly}>
                  {selectedTicket?.status === 'Open'
                    ? 'Your request is waiting for admin approval. Chat will open after it is approved.'
                    : selectedTicket?.status === 'Resolved'
                      ? 'This ticket is resolved. Conversation history is read-only.'
                      : selectedTicket?.status === 'Rejected'
                        ? 'This request was rejected. Submit a new request if you still need help.'
                        : 'Replies are unavailable for this ticket.'}
                </Text>
              )}
            </View>
          )}
        </ScrollView>

        {supportView === 'assistant' && (
        <View style={styles.composerArea}>
          <View style={[styles.composer, flowStep === 'ticket-pending' && styles.composerDisabled]}>
            <TextInput
              style={[styles.messageInput, flowStep !== 'topics' && styles.messageInputDisabled]}
              value={messageDraft}
              onChangeText={setMessageDraft}
              placeholder={flowStep === 'ticket-pending'
                ? 'Waiting for admin approval'
                : flowStep === 'live-choice'
                  ? 'Choose Yes or No above'
                  : 'Describe your problem...'}
              placeholderTextColor="#9AA49D"
              returnKeyType="send"
              onSubmitEditing={() => sendMessage(messageDraft)}
              editable={flowStep === 'topics'}
              accessibilityState={{ disabled: flowStep !== 'topics' }}
              accessibilityLabel="Type your support message"
            />
            <TouchableOpacity
              style={[styles.sendButton, (!messageDraft.trim() || flowStep !== 'topics') && styles.sendButtonDisabled]}
              onPress={() => sendMessage(messageDraft)}
              disabled={!messageDraft.trim() || flowStep !== 'topics'}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityState={{ disabled: !messageDraft.trim() || flowStep !== 'topics' }}
              accessibilityLabel="Send message">
              <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M22 2L11 13m11-11l-7 20-4-9-9-4 20-7z"
                  stroke="#FFFFFF"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </TouchableOpacity>
          </View>
          <Text style={styles.composerHint}>
            {flowStep === 'ticket-pending'
              ? 'Live chat requires admin approval'
              : 'BookBazar Support Assistant'}
          </Text>
        </View>
        )}
        {supportView === 'conversation' && selectedTicket?.status === 'In Progress' && (
          <View style={styles.composerArea}>
            <View style={styles.composer}>
              <TextInput
                style={styles.messageInput}
                value={replyDraft}
                onChangeText={setReplyDraft}
                maxLength={4000}
                placeholder="Reply to BookBazar Support…"
                placeholderTextColor="#9AA49D"
                returnKeyType="send"
                onSubmitEditing={sendTicketReply}
                editable={!sendingReply}
                accessibilityLabel="Reply to support"
              />
              <TouchableOpacity
                style={[styles.sendButton, (!replyDraft.trim() || sendingReply) && styles.sendButtonDisabled]}
                onPress={sendTicketReply}
                disabled={!replyDraft.trim() || sendingReply}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Send reply">
                <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
                  <Path d="M22 2L11 13m11-11l-7 20-4-9-9-4 20-7z" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              </TouchableOpacity>
            </View>
            <Text style={styles.composerHint}>{sendingReply ? 'Sending reply…' : 'Your conversation is saved securely'}</Text>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleGroup: {
    alignItems: 'center',
  },
  headerTitle: {
    color: '#344054',
    fontSize: 15,
    fontWeight: '700',
  },
  onlineStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: PRIMARY_GREEN,
    marginRight: 5,
  },
  onlineText: {
    color: '#87938A',
    fontSize: 10,
  },
  headerSpacer: {
    width: 36,
  },
  headerNavButton: {
    minWidth: 72,
    minHeight: 34,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  headerNavText: {
    color: PRIMARY_GREEN,
    fontSize: 11,
    fontWeight: '700',
  },
  chatScroll: {
    flex: 1,
  },
  chatContent: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 20,
  },
  dateSeparator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 10,
  },
  separatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#EEF2EF',
  },
  dateText: {
    color: '#9AA49D',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
  },
  messageGroup: {
    flexDirection: 'row',
    marginBottom: 14,
    alignItems: 'flex-end',
  },
  supportGroup: {
    justifyContent: 'flex-start',
  },
  userGroup: {
    justifyContent: 'flex-end',
  },
  botAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  messageBody: {
    maxWidth: '82%',
  },
  supportBody: {
    alignItems: 'flex-start',
  },
  userBody: {
    alignItems: 'flex-end',
  },
  messageBubble: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 16,
  },
  supportBubble: {
    backgroundColor: '#F4F7F5',
    borderBottomLeftRadius: 5,
  },
  userBubble: {
    backgroundColor: PRIMARY_GREEN,
    borderBottomRightRadius: 5,
  },
  messageText: {
    color: '#26352B',
    fontSize: 13,
    lineHeight: 19,
  },
  ticketCard: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DFE9E1',
  },
  ticketLabel: {
    color: '#87938A',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  ticketId: {
    color: '#26352B',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginTop: 5,
  },
  ticketStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: 9,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#FFF7E5',
  },
  pendingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D99B25',
    marginRight: 6,
  },
  ticketStatusText: {
    color: '#946B1A',
    fontSize: 10,
    fontWeight: '600',
  },
  ticketNote: {
    color: '#87938A',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 8,
  },
  choiceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  choiceYesButton: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderRadius: 19,
    backgroundColor: PRIMARY_GREEN,
  },
  choiceYesText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  choiceNoButton: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDE9DF',
  },
  choiceNoText: {
    color: '#536256',
    fontSize: 11,
    fontWeight: '600',
  },
  userMessageText: {
    color: '#FFFFFF',
  },
  messageTime: {
    color: '#9AA49D',
    fontSize: 9,
    marginTop: 4,
    marginHorizontal: 3,
  },
  userMessageTime: {
    textAlign: 'right',
  },
  topicSection: {
    marginTop: 4,
    marginBottom: 14,
    marginLeft: 38,
  },
  topicHeading: {
    color: '#87938A',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginBottom: 9,
  },
  topicList: {
    gap: 8,
  },
  topicButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDE9DF',
  },
  topicButtonText: {
    color: '#34483A',
    fontSize: 12,
    fontWeight: '600',
  },
  pendingNotice: {
    marginTop: 4,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#FFF9EC',
    borderWidth: 1,
    borderColor: '#F4E6C3',
  },
  pendingNoticeText: {
    color: '#806629',
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
  ticketListScreen: {
    gap: 10,
  },
  ticketListTitle: {
    color: '#26352B',
    fontSize: 16,
    fontWeight: '700',
  },
  ticketListSubtitle: {
    color: '#87938A',
    fontSize: 11,
    marginBottom: 4,
  },
  ticketListEmpty: {
    color: '#87938A',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    paddingVertical: 22,
  },
  supportTicketRow: {
    padding: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DFE9E1',
    backgroundColor: '#FFFFFF',
  },
  supportTicketRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  supportTicketId: {
    color: '#26352B',
    fontSize: 12,
    fontWeight: '700',
  },
  supportTicketStatus: {
    overflow: 'hidden',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 9,
    fontWeight: '700',
  },
  statusOpen: {
    color: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  statusInProgress: {
    color: '#A16207',
    backgroundColor: '#FEF3C7',
  },
  statusResolved: {
    color: '#38842C',
    backgroundColor: '#EDF8EB',
  },
  statusRejected: {
    color: '#B91C1C',
    backgroundColor: '#FEF2F2',
  },
  supportTicketSubject: {
    color: '#34483A',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
  },
  supportTicketDate: {
    color: '#9AA49D',
    fontSize: 10,
    marginTop: 5,
  },
  customerConversation: {
    flex: 1,
  },
  customerConversationHeader: {
    padding: 13,
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: '#F6F8F6',
    borderWidth: 1,
    borderColor: '#E6ECE7',
  },
  conversationStatus: {
    color: '#87938A',
    fontSize: 10,
    marginTop: 6,
  },
  customerConversationMessages: {
    gap: 10,
  },
  ticketChatMessage: {
    flexDirection: 'row',
    marginBottom: 3,
  },
  ticketChatAdmin: {
    justifyContent: 'flex-start',
  },
  ticketChatCustomer: {
    justifyContent: 'flex-end',
  },
  ticketChatBubble: {
    maxWidth: '84%',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
  },
  ticketChatAdminBubble: {
    backgroundColor: '#F2F6F3',
    borderBottomLeftRadius: 4,
  },
  ticketChatCustomerBubble: {
    backgroundColor: PRIMARY_GREEN,
    borderBottomRightRadius: 4,
  },
  ticketChatSender: {
    color: '#38842C',
    fontSize: 9,
    fontWeight: '700',
    marginBottom: 4,
  },
  ticketChatCustomerSender: {
    color: '#E9FFE8',
    textAlign: 'right',
  },
  ticketChatText: {
    color: '#26352B',
    fontSize: 12,
    lineHeight: 18,
  },
  ticketChatCustomerText: {
    color: '#FFFFFF',
  },
  ticketChatTime: {
    color: '#87938A',
    fontSize: 8,
    marginTop: 5,
  },
  ticketChatCustomerTime: {
    color: '#E5F5E5',
    textAlign: 'right',
  },
  supportErrorText: {
    color: '#B91C1C',
    fontSize: 11,
    paddingVertical: 8,
  },
  conversationReadOnly: {
    color: '#806629',
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
    borderRadius: 10,
    backgroundColor: '#FFF9EC',
  },
  automationNote: {
    color: '#A1AAA4',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 8,
  },
  composerArea: {
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: '#EEF2EF',
    backgroundColor: '#FFFFFF',
  },
  composer: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 15,
    paddingRight: 5,
    borderRadius: 25,
    backgroundColor: '#F6F8F6',
    borderWidth: 1,
    borderColor: '#E6ECE7',
  },
  composerDisabled: {
    backgroundColor: '#EEF1EE',
    borderColor: '#E1E6E1',
  },
  messageInput: {
    flex: 1,
    color: '#26352B',
    fontSize: 13,
    paddingVertical: 10,
  },
  messageInputDisabled: {
    color: '#9AA49D',
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PRIMARY_GREEN,
  },
  sendButtonDisabled: {
    backgroundColor: '#A9CDAA',
  },
  composerHint: {
    color: '#A1AAA4',
    fontSize: 9,
    textAlign: 'center',
    marginTop: 6,
  },
});

export default HelpSupportScreen;
