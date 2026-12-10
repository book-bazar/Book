import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Modal,
  Share,
  AppState,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { AppTextInput as TextInput } from '../../components/AppTextInput';
import { AppText as Text } from '../../components/AppText';
import ScreenHeaderTitle from '../../components/ScreenHeaderTitle';
import { showAppAlert } from '../../components/AppAlert';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useStatusBar } from '../../hooks/useStatusBar';
import BottomTabBar from '../../components/BottomTabBar';
import {
  createCommunityPost,
  getCommunities,
  getPersonalChats,
  getMyCommunityInvitations,
  respondToCommunityInvitation,
  getPersonalChatRequests,
  respondToPersonalChatRequest,
  searchChatUsers,
  setCommunityPostLike,
  addCommunityPostComment,
} from '../../services/api';
import { subscribeToForegroundNotifications } from '../../services/fcm';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 40;

const PRIMARY_GREEN = '#54AE44';
const isCommunityChatAvailable = community => (
  (community.type !== 'private' || community.isMember) &&
  community.status !== 'pending' &&
  community.status !== 'rejected' &&
  community.chat?.available !== false
);

const CommunitiesHeaderIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path
      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
      stroke={PRIMARY_GREEN}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const MembersIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
      stroke="#64748B"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const CommunityChatIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.8-3.6A7.5 7.5 0 1 1 20 11.5Z"
      stroke={PRIMARY_GREEN}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M8 11.5h.01M12.5 11.5h.01M17 11.5h.01" stroke={PRIMARY_GREEN} strokeWidth={2.2} strokeLinecap="round" />
  </Svg>
);

const InvitationBellIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path
      d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"
      stroke="#334155"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const SearchIcon = ({ color = '#64748B' }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="m21 21-4.35-4.35m2.35-5.15a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </Svg>
);

const ShareIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
      stroke="#64748B"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const PlusIcon = () => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 4v16m8-8H4"
      stroke="#FFFFFF"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const ThreeDotsIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M6 12a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm7.5 0a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm7.5 0a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z"
      fill="#64748B"
    />
  </Svg>
);

const HeartActionIcon = ({ filled }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill={filled ? "#EF4444" : "none"}>
    <Path
      d="M4.318 6.318a4.5 4.5 0 016.364 0L12 7.636l1.318-1.318a4.5 4.5 0 116.364 6.364L12 21.364l-7.682-7.682a4.5 4.5 0 010-6.364z"
      stroke={filled ? "#EF4444" : "#64748B"}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const CommentIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
      stroke="#64748B"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const WhatsAppIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path
      d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347z"
      fill="#FFFFFF"
    />
    <Path
      d="M12 2C6.477 2 2 6.477 2 12c0 2.137.672 4.116 1.82 5.74L2.05 21.95l4.316-1.73A9.957 9.957 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18a7.954 7.954 0 01-4.062-1.115l-.291-.173-2.56.1.688-2.496-.19-.302A7.958 7.958 0 014 12c0-4.411 3.589-8 8-8s8 3.589 8 8-3.589 8-8 8z"
      fill="#FFFFFF"
    />
  </Svg>
);

const InstagramIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"
      fill="#FFFFFF"
    />
  </Svg>
);

const FacebookIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path
      d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
      fill="#FFFFFF"
    />
  </Svg>
);

const CopyLinkIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path
      d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"
      stroke="#FFFFFF"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"
      stroke="#FFFFFF"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const CloseIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M18 6L6 18M6 6l12 12"
      stroke="#0F172A"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const SOCIAL_PLATFORMS = [
  { id: 'whatsapp', name: 'WhatsApp', color: '#25D366' },
  { id: 'instagram', name: 'Instagram', color: '#E1306C' },
  { id: 'facebook', name: 'Facebook', color: '#1877F2' },
  { id: 'twitter', name: 'Twitter / X', color: '#0F172A' },
  { id: 'linkedin', name: 'LinkedIn', color: '#0A66C2' },
  { id: 'copylink', name: 'Copy Link', color: '#64748B' },
];

const CommunityScreen = ({ navigation, route }) => {
  useStatusBar('dark-content');
  const [activeTab, setActiveTab] = useState('feed');
  const [communities, setCommunities] = useState([]);
  const [communityInvitations, setCommunityInvitations] = useState([]);
  const [personalChatRequests, setPersonalChatRequests] = useState([]);
  const [invitationsVisible, setInvitationsVisible] = useState(false);
  const [invitationsLoading, setInvitationsLoading] = useState(false);
  const [invitationError, setInvitationError] = useState('');
  const [respondingInvitationId, setRespondingInvitationId] = useState('');
  const [chatType, setChatType] = useState('community');
  const [personalChats, setPersonalChats] = useState([]);
  const [chatSearchText, setChatSearchText] = useState('');
  const [chatUserResults, setChatUserResults] = useState([]);
  const [chatSearchLoading, setChatSearchLoading] = useState(false);
  const [chatSearchError, setChatSearchError] = useState('');
  const [personalChatsError, setPersonalChatsError] = useState('');
  const [personalUnreadCountError, setPersonalUnreadCountError] = useState('');
  const [communityUnreadCountError, setCommunityUnreadCountError] = useState('');
  const [selectedCommunityId, setSelectedCommunityId] = useState('');
  const [communitySearchText, setCommunitySearchText] = useState('');
  const [communityChatSearchText, setCommunityChatSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [newPostText, setNewPostText] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [postError, setPostError] = useState('');
  const [activeImageIndexes, setActiveImageIndexes] = useState({});
  const feedPosts = useMemo(
    () => communities.flatMap(community =>
      (Array.isArray(community.posts) ? community.posts : []).map(post => ({
        ...post,
        title: post.title || post.text || '',
        body: post.body || '',
        images: Array.isArray(post.images)
          ? post.images
          : post.image
            ? [post.image]
            : [],
        user: post.author?.name || post.authorName || '',
        avatar: post.author?.avatar || post.avatar,
        timestamp: post.createdAt || post.timestamp || '',
        likes: Number(Array.isArray(post.likes) ? post.likes.length : post.likesCount ?? post.likes ?? 0) || 0,
        isLiked: Boolean(post.isLiked),
        comments: Array.isArray(post.comments) ? post.comments : [],
        commentsCount: Number(
          post.commentsCount ??
          post.commentCount ??
          (Array.isArray(post.comments) ? post.comments.length : 0)
        ) || 0,
        communityId: community.id,
        communityName: community.name,
      }))
    ),
    [communities]
  );
  const memberCommunities = useMemo(
    () => communities.filter(community => community.isMember),
    [communities]
  );
  const filteredCommunities = useMemo(() => {
    const query = communitySearchText.trim().toLowerCase();
    if (!query) return communities;
    return communities.filter(community => (
      `${community.name || ''} ${community.description || ''}`.toLowerCase().includes(query)
    ));
  }, [communities, communitySearchText]);

  const filteredCommunityChats = useMemo(() => {
    const query = communityChatSearchText.trim().toLowerCase();
    const availableCommunities = communities.filter(isCommunityChatAvailable);
    if (!query) return availableCommunities;
    return availableCommunities.filter(community => (
      (community.name || '').toLowerCase().includes(query)
    ));
  }, [communities, communityChatSearchText]);

  const loadCommunities = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setLoadError('');
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      const response = await getCommunities(token);
      const nextCommunities = response?.data;
      if (!Array.isArray(nextCommunities)) {
        throw new Error('The server returned an invalid communities response.');
      }
      const unreadCountsMissing = Boolean(token) && nextCommunities.some(community => (
        isCommunityChatAvailable(community) &&
        (community.unreadCount === undefined || community.unreadCount === null)
      ));
      setCommunityUnreadCountError(unreadCountsMissing
        ? 'Unread counts are unavailable because the community API response is missing unreadCount.'
        : '');
      if (unreadCountsMissing) {
        console.warn('[Chat] Authenticated community response is missing unreadCount.');
      }
      setCommunities(nextCommunities);
      setSelectedCommunityId(currentId =>
        nextCommunities.some(community => community.id === currentId && community.isMember)
          ? currentId
          : nextCommunities.find(community => community.isMember)?.id || ''
      );
    } catch (error) {
      setLoadError(error.message || 'Unable to load communities.');
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  const loadPersonalChats = useCallback(async () => {
    setPersonalChatsError('');
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) {
        setPersonalChats([]);
        setPersonalUnreadCountError('');
        return;
      }
      const response = await getPersonalChats(token);
      if (!Array.isArray(response?.data)) {
        throw new Error('The server returned an invalid personal chats response.');
      }
      const unreadCountsMissing = response.data.some(chat => (
        chat.unreadCount === undefined || chat.unreadCount === null
      ));
      setPersonalUnreadCountError(unreadCountsMissing
        ? 'Unread counts are unavailable because the personal chats API response is missing unreadCount.'
        : '');
      if (unreadCountsMissing) {
        console.warn('[Chat] Authenticated personal chats response is missing unreadCount.');
      }
      setPersonalChats(response.data);
    } catch (error) {
      setPersonalChatsError(error.message || 'Unable to load personal chats.');
    }
  }, []);

  const loadInvitations = useCallback(async () => {
    setInvitationsLoading(true);
    setInvitationError('');
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) {
        setCommunityInvitations([]);
        setPersonalChatRequests([]);
        setInvitationError('Sign in to view community invitations.');
        return;
      }
      const [invitationResponse, requestResponse] = await Promise.all([
        getMyCommunityInvitations(token),
        getPersonalChatRequests(token),
      ]);
      if (!Array.isArray(invitationResponse?.data) || !Array.isArray(requestResponse?.data)) {
        throw new Error('The server returned invalid community notifications.');
      }
      setCommunityInvitations(invitationResponse.data);
      setPersonalChatRequests(requestResponse.data);
    } catch (error) {
      setInvitationError(error.message || 'Unable to load community invitations.');
    } finally {
      setInvitationsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCommunities();
      loadInvitations();
      loadPersonalChats();
      const unsubscribe = subscribeToForegroundNotifications(remoteMessage => {
        const type = remoteMessage?.data?.type;
        if (type === 'personal_chat_request') loadInvitations();
        if (type === 'personal_chat' || type === 'community_chat') {
          loadCommunities(false);
          loadPersonalChats();
        }
      });
      const refreshInterval = setInterval(() => {
        loadInvitations();
        if (activeTab === 'chats') {
          loadCommunities(false);
          loadPersonalChats();
        }
      }, 30000);
      const appStateSubscription = AppState.addEventListener('change', state => {
        if (state === 'active') loadInvitations();
        if (state === 'active' && activeTab === 'chats') {
          loadCommunities(false);
          loadPersonalChats();
        }
      });
      return () => {
        unsubscribe();
        clearInterval(refreshInterval);
        appStateSubscription.remove();
      };
    }, [activeTab, loadCommunities, loadInvitations, loadPersonalChats])
  );

  const handlePersonalChatRequestResponse = async (chatRequest, decision) => {
    if (respondingInvitationId) return;
    setRespondingInvitationId(chatRequest.id);
    setInvitationError('');
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) throw new Error('Sign in to respond to this chat request.');
      await respondToPersonalChatRequest(token, chatRequest.id, decision);
      setPersonalChatRequests(current => current.filter(item => item.id !== chatRequest.id));
      if (decision === 'accept') {
        await loadPersonalChats();
        setInvitationsVisible(false);
        navigation.navigate('CommunityChat', {
          chat: {
            type: 'personal',
            userId: chatRequest.sender.id,
            name: chatRequest.sender.name,
            username: chatRequest.sender.username,
          },
        });
      }
    } catch (error) {
      setInvitationError(error.message || 'Unable to respond to this chat request.');
    } finally {
      setRespondingInvitationId('');
    }
  };

  useEffect(() => {
    if (!route?.params?.openChatRequests) return;
    setActiveTab('chats');
    setInvitationsVisible(true);
    loadInvitations();
    navigation.setParams({ openChatRequests: false });
  }, [loadInvitations, navigation, route?.params?.openChatRequests]);

  const openPersonalChat = person => {
    setPersonalChats(current => current.map(chat => (
      chat.id === person.id ? { ...chat, unreadCount: 0 } : chat
    )));
    setChatSearchText('');
    navigation.navigate('CommunityChat', {
      chat: {
        type: 'personal',
        userId: person.id,
        name: person.name,
        username: person.username,
      },
    });
  };

  const openCommunityChat = community => {
    setCommunities(current => current.map(item => (
      item.id === community.id ? { ...item, unreadCount: 0 } : item
    )));
    navigation.navigate('CommunityChat', {
      chat: {
        type: 'community',
        id: community.chat.id,
        name: community.name,
        avatar: community.image || community.imageUrl,
        chatAccess: community.chatAccess || 'all_members',
        isMember: community.isMember,
        isCreator: community.isCreator,
        members: community.members,
      },
    });
  };

  const renderUnreadBadge = unreadCount => {
    if (unreadCount === undefined || unreadCount === null) {
      return (
        <View style={[styles.chatUnreadBadge, styles.chatUnreadBadgeUnavailable]}>
          <Text
            style={styles.chatUnreadBadgeText}
            accessibilityLabel="Unread count unavailable">
            !
          </Text>
        </View>
      );
    }
    const count = Number(unreadCount);
    if (!Number.isFinite(count) || count < 0) {
      return (
        <View style={[styles.chatUnreadBadge, styles.chatUnreadBadgeUnavailable]}>
          <Text
            style={styles.chatUnreadBadgeText}
            accessibilityLabel="Unread count unavailable">
            !
          </Text>
        </View>
      );
    }
    if (count === 0) return null;
    return (
      <View style={styles.chatUnreadBadge}>
        <Text style={styles.chatUnreadBadgeText}>{count > 99 ? '99+' : count}</Text>
      </View>
    );
  };

  useEffect(() => {
    const username = chatSearchText.trim().replace(/^@/, '');
    if (activeTab !== 'chats' || chatType !== 'personal' || username.length < 2) {
      setChatUserResults([]);
      setChatSearchLoading(false);
      setChatSearchError('');
      return undefined;
    }

    let isCurrentSearch = true;
    const timeout = setTimeout(async () => {
      setChatSearchLoading(true);
      setChatSearchError('');
      try {
        const token = await AsyncStorage.getItem('@bookbazar/auth-token');
        if (!token) throw new Error('Sign in to search for people.');
        const response = await searchChatUsers(token, username);
        if (!Array.isArray(response?.data)) {
          throw new Error('The server returned invalid user search results.');
        }
        if (isCurrentSearch) setChatUserResults(response.data);
      } catch (error) {
        if (isCurrentSearch) setChatSearchError(error.message || 'Unable to search users.');
      } finally {
        if (isCurrentSearch) setChatSearchLoading(false);
      }
    }, 300);

    return () => {
      isCurrentSearch = false;
      clearTimeout(timeout);
    };
  }, [activeTab, chatSearchText, chatType]);

  const handleInvitationResponse = async (invitation, response) => {
    if (respondingInvitationId) return;
    setRespondingInvitationId(invitation.id);
    setInvitationError('');
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) throw new Error('Sign in to respond to this invitation.');
      await respondToCommunityInvitation(token, invitation.communityId, response);
      setCommunityInvitations(current => current.filter(item => item.id !== invitation.id));
      if (response === 'accept') await loadCommunities();
    } catch (error) {
      setInvitationError(error.message || 'Unable to respond to this invitation.');
    } finally {
      setRespondingInvitationId('');
    }
  };

  const [shareModalVisible, setShareModalVisible] = useState(false);
  const [selectedShareItem, setSelectedShareItem] = useState(null);

  const handleShareClick = item => {
    setSelectedShareItem(item);
    setShareModalVisible(true);
  };

  const handlePlatformShare = async platform => {
    setShareModalVisible(false);
    const shareMessage = selectedShareItem
      ? `Check out "${selectedShareItem.title || selectedShareItem.name || 'this post'}" on BookBazar!`
      : 'Check out BookBazar!';

    try {
      await Share.share({
        message: `${shareMessage} Shared via ${platform.name}`,
        title: 'BookBazar Share',
      });
    } catch (error) {
      console.log('Share error:', error);
    }
  };

  const [selectedPostComments, setSelectedPostComments] = useState(null);
  const [newCommentText, setNewCommentText] = useState('');
  const [likeBusyPostId, setLikeBusyPostId] = useState('');
  const [isCommenting, setIsCommenting] = useState(false);

  const updatePostInState = updatedPost => {
    setCommunities(current => current.map(community => {
      if (!(community.posts || []).some(post => post.id === updatedPost.id)) return community;
      return {
        ...community,
        posts: community.posts.map(post => (
          post.id === updatedPost.id ? { ...post, ...updatedPost } : post
        )),
      };
    }));
    setSelectedPostComments(current => (
      current?.id === updatedPost.id ? { ...current, ...updatedPost } : current
    ));
  };

  const handlePostLike = async post => {
    if (likeBusyPostId) return;
    setLikeBusyPostId(post.id);
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) throw new Error('Sign in to like a community post.');
      const response = await setCommunityPostLike(
        token,
        post.communityId,
        post.id,
        !post.isLiked
      );
      if (!response?.data) throw new Error('The server did not return the updated post.');
      updatePostInState(response.data);
    } catch (error) {
      showAppAlert('Unable to update like', error.message || 'Please try again.');
    } finally {
      setLikeBusyPostId('');
    }
  };

  const handleAddComment = async () => {
    const text = newCommentText.trim();
    if (!text || !selectedPostComments || isCommenting) return;
    setIsCommenting(true);
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) throw new Error('Sign in to comment on a community post.');
      const response = await addCommunityPostComment(
        token,
        selectedPostComments.communityId,
        selectedPostComments.id,
        text
      );
      if (!response?.data) throw new Error('The server did not return the updated post.');
      updatePostInState(response.data);
      setNewCommentText('');
    } catch (error) {
      showAppAlert('Unable to add comment', error.message || 'Please try again.');
    } finally {
      setIsCommenting(false);
    }
  };

  const handleCreatePost = async () => {
    const text = newPostText.trim();
    if (!text || !selectedCommunityId || isPosting) return;

    setIsPosting(true);
    setPostError('');
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) {
        throw new Error('Sign in to publish a community post.');
      }
      await createCommunityPost(token, selectedCommunityId, text);
      setNewPostText('');
      await loadCommunities();
    } catch (error) {
      setPostError(error.message || 'Unable to publish your post.');
    } finally {
      setIsPosting(false);
    }
  };

  const pendingNotificationCount = communityInvitations.length + personalChatRequests.length;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top Header Bar */}
      <View style={styles.topHeaderBar}>
        <CommunitiesHeaderIcon />
        <ScreenHeaderTitle style={styles.topHeaderTitle}>Communities</ScreenHeaderTitle>
        <TouchableOpacity
          style={styles.invitationBellButton}
          accessibilityRole="button"
          accessibilityLabel={
            pendingNotificationCount
              ? `Community notifications, ${pendingNotificationCount} pending`
              : 'Community notifications'
          }
          onPress={() => setInvitationsVisible(true)}
          activeOpacity={0.7}>
          <InvitationBellIcon />
          {pendingNotificationCount > 0 ? (
            <View style={styles.invitationNotificationBadge}>
              <Text style={styles.invitationNotificationBadgeText}>
                {pendingNotificationCount > 9 ? '9+' : pendingNotificationCount}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>



        {/* Sub-Navigation Tabs Row */}
        <View style={styles.subNavTabsRow}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'feed' && styles.tabBtnActive]}
            onPress={() => setActiveTab('feed')}
            activeOpacity={0.7}>
            <Text style={[styles.tabBtnText, activeTab === 'feed' && styles.tabBtnTextActive]}>
              Feeds
            </Text>
            <View style={[styles.badgeCountPill, activeTab === 'feed' && styles.badgeCountPillActive]}>
              <Text style={[styles.badgeCountText, activeTab === 'feed' && styles.badgeCountTextActive]}>{feedPosts.length}</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'communities' && styles.tabBtnActive]}
            onPress={() => setActiveTab('communities')}
            activeOpacity={0.7}>
            <Text style={[styles.tabBtnText, activeTab === 'communities' && styles.tabBtnTextActive]}>
              Communities
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'chats' && styles.tabBtnActive]}
            onPress={() => setActiveTab('chats')}
            activeOpacity={0.7}>
            <Text style={[styles.tabBtnText, activeTab === 'chats' && styles.tabBtnTextActive]}>
              Chats
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'feed' ? (
          /* Feed Posts View */
          <View style={styles.feedListContainer}>
            <View style={styles.createPostCard}>
              <Text style={styles.createPostHeading}>Share with your community</Text>
              {memberCommunities.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.postCommunityPicker}>
                  {memberCommunities.map(community => (
                    <TouchableOpacity
                      key={community.id}
                      style={[
                        styles.postCommunityOption,
                        selectedCommunityId === community.id && styles.postCommunityOptionActive,
                      ]}
                      onPress={() => setSelectedCommunityId(community.id)}
                      activeOpacity={0.8}>
                      <Text
                        style={[
                          styles.postCommunityOptionText,
                          selectedCommunityId === community.id && styles.postCommunityOptionTextActive,
                        ]}>
                        {community.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              ) : (
                <Text style={styles.emptyStateText}>Join a community to share a post.</Text>
              )}
              <TextInput
                style={styles.createPostInput}
                placeholder="What are you reading today?"
                placeholderTextColor="#94A3B8"
                value={newPostText}
                onChangeText={setNewPostText}
                multiline
                maxLength={280}
              />
              <View style={styles.createPostFooter}>
                <Text style={styles.postCharacterCount}>{newPostText.length}/280</Text>
                <TouchableOpacity
                  style={[styles.publishPostButton, (!newPostText.trim() || !selectedCommunityId || isPosting) && styles.publishPostButtonDisabled]}
                  onPress={handleCreatePost}
                  disabled={!newPostText.trim() || !selectedCommunityId || isPosting}
                  activeOpacity={0.8}>
                  <Text style={styles.publishPostText}>{isPosting ? 'Posting…' : 'Post'}</Text>
                </TouchableOpacity>
              </View>
              {!!postError && <Text style={styles.errorText}>{postError}</Text>}
            </View>

            {loading ? (
              <Text style={styles.emptyStateText}>Loading community posts…</Text>
            ) : loadError ? (
              <View style={styles.emptyStateContainer}>
                <Text style={styles.errorText}>{loadError}</Text>
                <TouchableOpacity onPress={loadCommunities} style={styles.retryButton}>
                  <Text style={styles.retryButtonText}>Try again</Text>
                </TouchableOpacity>
              </View>
            ) : feedPosts.length === 0 ? (
              <Text style={styles.emptyStateText}>No posts have been shared yet.</Text>
            ) : feedPosts.map(post => (
              <View key={post.id} style={styles.feedPostCard}>
                {/* User Header */}
                <View style={styles.postUserHeader}>
                  {post.avatar ? (
                    <Image source={{ uri: post.avatar }} style={styles.userAvatarImage} />
                  ) : (
                    <View style={styles.userAvatarPlaceholder} />
                  )}
                  <View style={styles.userMetaGroup}>
                    {post.user ? <Text style={styles.userNameText}>{post.user}</Text> : null}
                    <Text style={styles.postTimestampText}>
                      {post.timestamp ? new Date(post.timestamp).toLocaleString() : post.communityName}
                    </Text>
                  </View>
                  <TouchableOpacity style={styles.threeDotsBtn} activeOpacity={0.7}>
                    <ThreeDotsIcon />
                  </TouchableOpacity>
                </View>

                {/* Post Title */}
                <Text style={styles.postTitleText}>{post.title}</Text>

                {/* Post Body (if present) */}
                {post.body && <Text style={styles.postBodyText}>{post.body}</Text>}

                {/* Large Image Slider (if present) */}
                {post.images && post.images.length > 0 && (
                  <View style={styles.sliderOuterFrame}>
                    <ScrollView
                      horizontal
                      pagingEnabled
                      showsHorizontalScrollIndicator={false}
                      onScroll={e => {
                        const slide = Math.round(
                          e.nativeEvent.contentOffset.x / (CARD_WIDTH - 32)
                        );
                        setActiveImageIndexes(prev => ({ ...prev, [post.id]: slide }));
                      }}
                      scrollEventThrottle={16}>
                      {post.images.map((imgUrl, idx) => (
                        <Image
                          key={idx}
                          source={{ uri: imgUrl }}
                          style={styles.largeSliderImage}
                          resizeMode="cover"
                        />
                      ))}
                    </ScrollView>

                    {/* Pagination Dots Overlay */}
                    {post.images.length > 1 && (
                      <View style={styles.sliderDotsOverlay}>
                        {post.images.map((_, idx) => (
                          <View
                            key={idx}
                            style={[
                              styles.sliderDot,
                              (activeImageIndexes[post.id] || 0) === idx && styles.sliderDotActive,
                            ]}
                          />
                        ))}
                      </View>
                    )}
                  </View>
                )}

                {/* Interactive Actions Row: Like, Comment, Share */}
                <View style={styles.postActionsBar}>
                  <TouchableOpacity
                    style={styles.actionItemBtn}
                    onPress={() => handlePostLike(post)}
                    disabled={likeBusyPostId === post.id}
                    activeOpacity={0.7}>
                    <HeartActionIcon filled={post.isLiked} />
                    <Text style={[styles.actionItemText, post.isLiked && styles.actionItemTextLiked]}>
                      {post.likes} Likes
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionItemBtn}
                    onPress={() => {
                      setNewCommentText('');
                      setSelectedPostComments(post);
                    }}
                    activeOpacity={0.7}>
                    <CommentIcon />
                    <Text style={styles.actionItemText}>
                      {post.commentsCount} Comments
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionItemBtn}
                    onPress={() => handleShareClick(post)}
                    activeOpacity={0.7}>
                    <ShareIcon />
                    <Text style={styles.actionItemText}>Share</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        ) : activeTab === 'communities' ? (
          <View>
            <View style={styles.sectionHeaderRow}>
              <Text variant="h3" style={styles.sectionTitle}>Communities</Text>
              <TouchableOpacity activeOpacity={0.7} onPress={() => navigation.navigate('RecommendedCommunities')}>
                <Text style={styles.viewAllText}>View all</Text>
              </TouchableOpacity>
            </View>

            {/* Horizontal Circle Avatars */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.circlesScrollContainer}>
              {communities.map(item => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.circleItemWrapper}
                  onPress={() => navigation.navigate('CommunityDetails', {
                    community: item,
                  })}
                  activeOpacity={0.85}>
                  <View style={styles.avatarCircleFrame}>
                    {(item.image || item.imageUrl) && (
                      <Image source={{ uri: item.image || item.imageUrl }} style={styles.avatarImage} />
                    )}
                  </View>
                  <Text style={styles.avatarLabelText}>{item.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.recommendedTitle}>All Communities</Text>
            <View style={styles.communitySearchBar}>
              <SearchIcon color="#64748B" />
              <TextInput
                style={styles.communitySearchInput}
                value={communitySearchText}
                onChangeText={setCommunitySearchText}
                placeholder="Search communities"
                placeholderTextColor="#94A3B8"
                returnKeyType="search"
              />
            </View>
            {loading ? (
              <Text style={styles.emptyStateText}>Loading communities…</Text>
            ) : loadError ? (
              <View style={styles.emptyStateContainer}>
                <Text style={styles.errorText}>{loadError}</Text>
                <TouchableOpacity onPress={loadCommunities} style={styles.retryButton}>
                  <Text style={styles.retryButtonText}>Try again</Text>
                </TouchableOpacity>
              </View>
            ) : communities.length === 0 ? (
              <Text style={styles.emptyStateText}>No communities are available yet.</Text>
            ) : filteredCommunities.length === 0 ? (
              <Text style={styles.emptyStateText}>No communities match your search.</Text>
            ) : filteredCommunities.map(community => {
              const memberCount = Number(
                community.memberCount ?? community.members?.length ?? 0
              );
              const image = community.image || community.imageUrl;
              return (
                <TouchableOpacity
                  key={community.id}
                  style={styles.recommendedCard}
                  onPress={() => navigation.navigate('CommunityDetails', {
                    community: { ...community, image },
                  })}
                  activeOpacity={0.9}>
                  {image ? (
                    <View style={styles.cardImageFrame}>
                      <Image source={{ uri: image }} style={styles.cardHeroImage} resizeMode="cover" />
                      {community.type ? (
                        <View style={styles.publicGlassTag}>
                          <Text style={styles.glassTagText}>{community.type}</Text>
                        </View>
                      ) : null}
                    </View>
                  ) : null}
                  <View style={styles.cardContentBox}>
                    <View style={styles.cardTitleRow}>
                      <Text style={styles.communityCardTitle}>{community.name}</Text>
                      {isCommunityChatAvailable(community) && (
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={`Open ${community.name} chat`}
                          style={styles.communityChatButton}
                          onPress={event => {
                            event.stopPropagation();
                            navigation.navigate('CommunityChat', {
                              chat: {
                                id: community.chat?.id || community.id,
                                name: community.name,
                                avatar: image,
                                chatAccess: community.chatAccess || 'all_members',
                                isMember: community.isMember,
                                isCreator: community.isCreator,
                                members: community.members,
                              },
                            });
                          }}
                          activeOpacity={0.75}>
                          <CommunityChatIcon />
                          <Text style={styles.communityChatText}>Chat</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    <View style={styles.cardStatsRow}>
                      <View style={styles.statGroup}>
                        <MembersIcon />
                        <Text style={styles.statText}>{memberCount}</Text>
                      </View>
                      <TouchableOpacity
                        style={styles.shareGroup}
                        onPress={() => handleShareClick({ title: community.name })}
                        activeOpacity={0.7}>
                        <ShareIcon />
                        <Text style={styles.shareText}>Share</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
          <View style={styles.chatsMainWrapper}>
            <View style={styles.chatsHeaderRow}>
              <View>
                <Text style={styles.greetingNameText}>Chats</Text>
              </View>
            </View>
            <View style={styles.chatTypeTabs}>
              {['community', 'personal'].map(type => (
                <TouchableOpacity
                  key={type}
                  style={[styles.chatTypeTab, chatType === type && styles.chatTypeTabActive]}
                  onPress={() => {
                    setChatType(type);
                    setChatSearchText('');
                    setCommunityChatSearchText('');
                  }}
                  activeOpacity={0.8}>
                  <Text style={[styles.chatTypeTabText, chatType === type && styles.chatTypeTabTextActive]}>
                    {type === 'community' ? 'Community' : 'Personal'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {chatType === 'community' ? (
              <>
                <View style={styles.chatSearchBar}>
                  <SearchIcon />
                  <TextInput
                    style={styles.chatSearchInput}
                    value={communityChatSearchText}
                    onChangeText={setCommunityChatSearchText}
                    placeholder="Search communities"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="search"
                  />
                </View>
                {communityUnreadCountError ? (
                  <Text style={styles.errorText}>{communityUnreadCountError}</Text>
                ) : null}
                {communities.filter(isCommunityChatAvailable).length === 0 ? (
                  <Text style={styles.emptyStateText}>
                    Approved community chats will appear here.
                  </Text>
                ) : filteredCommunityChats.length === 0 ? (
                  <Text style={styles.emptyStateText}>No communities match your search.</Text>
                ) : (
                  <View style={styles.chatsListContainer}>
                    {filteredCommunityChats.map(community => (
                      <TouchableOpacity
                        key={community.id}
                        style={styles.chatRowItem}
                        onPress={() => openCommunityChat(community)}
                        activeOpacity={0.8}>
                        {community.image || community.imageUrl ? (
                          <Image
                            source={{ uri: community.image || community.imageUrl }}
                            style={styles.chatUserAvatar}
                          />
                        ) : (
                          <View style={styles.chatUserAvatar} />
                        )}
                        <View style={styles.chatMiddleContent}>
                          <Text style={styles.chatUserNameText}>{community.name}</Text>
                          <Text style={styles.chatBodyText}>
                            Community group chat · {community.memberCount || 0} members
                          </Text>
                        </View>
                        <View style={styles.chatRightMeta}>
                          <Text style={styles.chatTimeText}>Open</Text>
                          {renderUnreadBadge(community.unreadCount)}
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </>
            ) : (
              <View>
                <View style={styles.chatSearchBar}>
                  <SearchIcon />
                  <TextInput
                    style={styles.chatSearchInput}
                    value={chatSearchText}
                    onChangeText={setChatSearchText}
                    placeholder="Search people by username"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="search"
                  />
                </View>
                {personalUnreadCountError ? (
                  <Text style={styles.errorText}>{personalUnreadCountError}</Text>
                ) : null}
                {personalChatsError ? (
                  <View style={styles.emptyStateContainer}>
                    <Text style={styles.errorText}>{personalChatsError}</Text>
                    <TouchableOpacity onPress={loadPersonalChats} style={styles.retryButton}>
                      <Text style={styles.retryButtonText}>Try again</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
                {chatSearchError ? <Text style={styles.errorText}>{chatSearchError}</Text> : null}
                {chatSearchText.trim().replace(/^@/, '').length >= 2 ? (
                  chatSearchLoading ? (
                    <Text style={styles.emptyStateText}>Searching people…</Text>
                  ) : chatUserResults.length ? (
                    <View style={styles.chatsListContainer}>
                      {chatUserResults.map(user => (
                        <TouchableOpacity
                          key={user.id}
                          style={styles.chatRowItem}
                          onPress={() => {
                            setChatSearchText('');
                            navigation.navigate('CommunityChat', {
                              chat: {
                                type: 'personal',
                                userId: user.id,
                                name: user.name,
                                username: user.username,
                              },
                            });
                          }}
                          activeOpacity={0.8}>
                          <View style={styles.chatUserAvatar} />
                          <View style={styles.chatMiddleContent}>
                            <Text style={styles.chatUserNameText}>{user.name}</Text>
                            <Text style={styles.chatBodyText}>@{user.username}</Text>
                          </View>
                          <Text style={styles.chatTimeText}>Message</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  ) : (
                    <Text style={styles.emptyStateText}>No users found with that username.</Text>
                  )
                ) : personalChats.length ? (
                  <View style={styles.chatsListContainer}>
                    {personalChats.map(person => (
                      <TouchableOpacity
                        key={person.id}
                        style={styles.chatRowItem}
                        onPress={() => openPersonalChat(person)}
                        activeOpacity={0.8}>
                        <View style={styles.chatUserAvatar} />
                        <View style={styles.chatMiddleContent}>
                          <Text style={styles.chatUserNameText}>{person.name}</Text>
                          <Text style={styles.chatBodyText}>
                            {person.lastMessage || `@${person.username}`}
                          </Text>
                        </View>
                        <View style={styles.chatRightMeta}>
                          <Text style={styles.chatTimeText}>Open</Text>
                          {renderUnreadBadge(person.unreadCount)}
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.emptyStateText}>
                    Search by username to start a personal chat.
                  </Text>
                )}
              </View>
            )}
          </View>
        )}

      </ScrollView>

      {activeTab === 'communities' ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Create community"
          style={styles.createCommunityFab}
          onPress={() => navigation.navigate('CreateCommunity')}
          activeOpacity={0.85}>
          <PlusIcon />
        </TouchableOpacity>
      ) : null}

      {/* Bottom Main Navigation Tab Bar */}
      <BottomTabBar activeTab="Community" navigation={navigation} />

      <Modal
        visible={invitationsVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setInvitationsVisible(false)}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setInvitationsVisible(false)}>
          <TouchableOpacity activeOpacity={1} style={styles.invitationSheet}>
            <View style={styles.invitationSheetHeader}>
              <View>
                <Text style={styles.invitationSheetTitle}>Notifications</Text>
                <Text style={styles.invitationSheetSubtitle}>Community invitations and chat requests</Text>
              </View>
              <TouchableOpacity
                onPress={() => setInvitationsVisible(false)}
                style={styles.closeModalBtn}
                accessibilityRole="button"
                accessibilityLabel="Close invitations">
                <CloseIcon />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {invitationsLoading ? <Text style={styles.emptyStateText}>Loading invitations…</Text> : null}
              {invitationError ? (
                <View style={styles.emptyStateContainer}>
                  <Text style={styles.errorText}>{invitationError}</Text>
                  <TouchableOpacity onPress={loadInvitations} style={styles.retryButton}>
                    <Text style={styles.retryButtonText}>Try again</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
              {!invitationsLoading && !invitationError && pendingNotificationCount === 0 ? (
                <Text style={styles.emptyStateText}>You have no pending notifications.</Text>
              ) : null}
              {personalChatRequests.length > 0 ? (
                <>
                  <Text style={styles.notificationSectionTitle}>Personal chat requests</Text>
                  {personalChatRequests.map(chatRequest => (
                    <View key={chatRequest.id} style={styles.invitationCard}>
                      <View style={styles.invitationDetails}>
                        <Text style={styles.invitationName}>{chatRequest.sender.name}</Text>
                        <Text style={styles.invitationMeta}>{chatRequest.text}</Text>
                        <View style={styles.invitationActions}>
                          <TouchableOpacity
                            style={[styles.acceptInvitationButton, respondingInvitationId === chatRequest.id && styles.disabledInvitationButton]}
                            onPress={() => handlePersonalChatRequestResponse(chatRequest, 'accept')}
                            disabled={Boolean(respondingInvitationId)}
                            activeOpacity={0.8}>
                            <Text style={styles.acceptInvitationText}>
                              {respondingInvitationId === chatRequest.id ? 'Please wait…' : 'Accept'}
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.declineInvitationButton}
                            onPress={() => handlePersonalChatRequestResponse(chatRequest, 'decline')}
                            disabled={Boolean(respondingInvitationId)}
                            activeOpacity={0.8}>
                            <Text style={styles.declineInvitationText}>Decline</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  ))}
                </>
              ) : null}
              {communityInvitations.length > 0 ? (
                <Text style={styles.notificationSectionTitle}>Community invitations</Text>
              ) : null}
              {communityInvitations.map(invitation => (
                <View key={invitation.id} style={styles.invitationCard}>
                  {invitation.communityImage ? (
                    <Image source={{ uri: invitation.communityImage }} style={styles.invitationImage} />
                  ) : null}
                  <View style={styles.invitationDetails}>
                    <Text style={styles.invitationName}>{invitation.communityName}</Text>
                    <Text style={styles.invitationMeta}>
                      Invited by {invitation.invitedBy} · {invitation.communityType}
                    </Text>
                    <View style={styles.invitationActions}>
                      <TouchableOpacity
                        style={[styles.acceptInvitationButton, respondingInvitationId === invitation.id && styles.disabledInvitationButton]}
                        onPress={() => handleInvitationResponse(invitation, 'accept')}
                        disabled={Boolean(respondingInvitationId)}
                        activeOpacity={0.8}>
                        <Text style={styles.acceptInvitationText}>
                          {respondingInvitationId === invitation.id ? 'Please wait…' : 'Accept'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.declineInvitationButton}
                        onPress={() => handleInvitationResponse(invitation, 'decline')}
                        disabled={Boolean(respondingInvitationId)}
                        activeOpacity={0.8}>
                        <Text style={styles.declineInvitationText}>Decline</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Comments Popup Modal */}
      <Modal
        visible={!!selectedPostComments}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedPostComments(null)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setSelectedPostComments(null)}
          />
            <View style={styles.modalContainer}>
              <View style={styles.modalContent}>
              {/* Modal Drag Handle & Header */}
              <View style={styles.modalHeader}>
                <View style={styles.modalDragHandle} />
                <View style={styles.modalTitleRow}>
                  <Text style={styles.modalTitle}>
                    Comments (
                    {selectedPostComments?.comments?.length || 0}
                    )
                  </Text>
                  <TouchableOpacity
                    onPress={() => setSelectedPostComments(null)}
                    style={styles.closeModalBtn}
                    activeOpacity={0.7}>
                    <CloseIcon />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Comments Scrollable List */}
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.commentsListScroll}>
                {selectedPostComments?.comments?.length > 0 ? (
                  selectedPostComments.comments.map(item => (
                    <View key={item.id} style={styles.commentItemRow}>
                      {item.avatar ? (
                        <Image source={{ uri: item.avatar }} style={styles.commentUserAvatar} />
                      ) : null}
                      <View style={styles.commentTextBubble}>
                        <View style={styles.commentMetaRow}>
                          <Text style={styles.commentUserName}>{item.author?.name || item.user?.name || item.userName || 'Community member'}</Text>
                          <Text style={styles.commentTimeText}>
                            {item.createdAt ? new Date(item.createdAt).toLocaleString() : item.time}
                          </Text>
                        </View>
                        <Text style={styles.commentBodyText}>{item.text || item.body}</Text>
                      </View>
                    </View>
                  ))
                ) : (
                  <View style={styles.emptyCommentsBox}>
                    <Text style={styles.emptyCommentsText}>
                      No comments have been added yet.
                    </Text>
                  </View>
                )}
              </ScrollView>
              <View style={styles.addCommentInputBar}>
                <TextInput
                  style={styles.commentTextInput}
                  value={newCommentText}
                  onChangeText={setNewCommentText}
                  placeholder="Write a comment..."
                  placeholderTextColor="#94A3B8"
                  maxLength={500}
                  returnKeyType="send"
                  onSubmitEditing={handleAddComment}
                  editable={!isCommenting}
                />
                <TouchableOpacity
                  style={[
                    styles.sendCommentBtn,
                    (!newCommentText.trim() || isCommenting) && styles.sendCommentBtnDisabled,
                  ]}
                  onPress={handleAddComment}
                  disabled={!newCommentText.trim() || isCommenting}
                  activeOpacity={0.8}>
                  <Text style={styles.sendCommentBtnText}>{isCommenting ? '…' : '↑'}</Text>
                </TouchableOpacity>
              </View>
              </View>
            </View>
        </View>
      </Modal>
      {/* Share Social Media Popup Sheet */}
      <Modal
        visible={shareModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShareModalVisible(false)}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShareModalVisible(false)}>
          <TouchableOpacity activeOpacity={1} style={styles.shareSheetContent}>
            <View style={styles.modalDragHandle} />

            <View style={styles.shareSheetHeader}>
              <Text style={styles.shareSheetTitle}>Share via</Text>
              <TouchableOpacity
                onPress={() => setShareModalVisible(false)}
                style={styles.closeModalBtn}
                activeOpacity={0.7}>
                <CloseIcon />
              </TouchableOpacity>
            </View>

            {/* Grid of Social Media Options */}
            <View style={styles.shareOptionsGrid}>
              {SOCIAL_PLATFORMS.map(platform => (
                <TouchableOpacity
                  key={platform.id}
                  style={styles.shareOptionItem}
                  onPress={() => handlePlatformShare(platform)}
                  activeOpacity={0.8}>
                  <View style={[styles.platformIconCircle, { backgroundColor: platform.color }]}>
                    {platform.id === 'whatsapp' && <WhatsAppIcon />}
                    {platform.id === 'instagram' && <InstagramIcon />}
                    {platform.id === 'facebook' && <FacebookIcon />}
                    {platform.id === 'copylink' && <CopyLinkIcon />}
                    {platform.id !== 'whatsapp' &&
                      platform.id !== 'instagram' &&
                      platform.id !== 'facebook' &&
                      platform.id !== 'copylink' && <ShareIcon />}
                  </View>
                  <Text style={styles.platformNameText}>{platform.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  shareSheetContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 36,
    alignItems: 'center',
    width: '100%',
  },
  shareSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 20,
  },
  shareSheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  shareOptionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justify: 'space-between',
    width: '100%',
    rowGap: 20,
  },
  shareOptionItem: {
    width: '30%',
    alignItems: 'center',
    gap: 8,
  },
  platformIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  platformNameText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  invitationSheet: {
    width: '100%',
    maxHeight: '80%',
    minHeight: '35%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
  },
  invitationSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  invitationSheetTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
  },
  invitationSheetSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 3,
  },
  notificationSectionTitle: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 8,
  },
  modalContainer: {
    width: '100%',
    maxHeight: '80%',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    maxHeight: '100%',
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  modalDragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    marginBottom: 12,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  closeModalBtn: {
    padding: 6,
  },
  commentsListScroll: {
    gap: 14,
    paddingVertical: 8,
  },
  commentItemRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  commentUserAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#E2E8F0',
  },
  commentTextBubble: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  commentMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  commentUserName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  commentTimeText: {
    fontSize: 11,
    color: '#94A3B8',
  },
  commentBodyText: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
  },
  emptyCommentsBox: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyCommentsText: {
    fontSize: 14,
    color: '#94A3B8',
  },
  addCommentInputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 12,
    marginTop: 12,
    gap: 10,
  },
  currentInputAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  commentTextInput: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 20,
    paddingHorizontal: 16,
    height: 44,
    fontSize: 14,
    color: '#0F172A',
  },
  sendCommentBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: PRIMARY_GREEN,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendCommentBtnDisabled: {
    backgroundColor: '#CBD5E1',
  },
  sendCommentBtnText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 22,
  },
  chatsMainWrapper: {
    paddingTop: 4,
    paddingBottom: 24,
  },
  chatTypeTabs: {
    flexDirection: 'row',
    padding: 4,
    backgroundColor: '#EEF3F5',
    borderRadius: 24,
    marginBottom: 18,
  },
  chatTypeTab: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  chatTypeTabActive: {
    backgroundColor: PRIMARY_GREEN,
  },
  chatTypeTabText: {
    color: '#526171',
    fontSize: 13,
    fontWeight: '600',
  },
  chatTypeTabTextActive: {
    color: '#FFFFFF',
  },
  invitationCard: { flexDirection: 'row', padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 14, backgroundColor: '#FFFFFF' },
  invitationImage: { width: 56, height: 56, borderRadius: 12, marginRight: 12 },
  invitationDetails: { flex: 1 },
  invitationName: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  invitationMeta: { fontSize: 12, color: '#64748B', marginTop: 4 },
  invitationActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  acceptInvitationButton: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 18, backgroundColor: PRIMARY_GREEN },
  acceptInvitationText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  declineInvitationButton: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 18, backgroundColor: '#F1F5F9' },
  declineInvitationText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  disabledInvitationButton: { opacity: 0.6 },
  chatsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  greetingSubtext: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  greetingNameText: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
  },
  chatsHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chatSearchBar: {
    height: 50,
    borderRadius: 15,
    backgroundColor: '#F4F8F2',
    borderWidth: 1,
    borderColor: '#E1EBDD',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  chatSearchInput: {
    flex: 1,
    height: '100%',
    color: '#0F172A',
    fontSize: 14,
    marginLeft: 9,
  },
  clearSearchText: {
    color: PRIMARY_GREEN,
    fontSize: 12,
    fontWeight: '700',
  },
  circleActionBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 1,
  },
  chatsListContainer: {
    gap: 16,
  },
  chatRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 14,
  },
  chatUserAvatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#E2E8F0',
  },
  chatMiddleContent: {
    flex: 1,
    gap: 4,
  },
  chatNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chatUserNameText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  chatBodyText: {
    fontSize: 13,
    color: '#64748B',
  },
  typingStatusText: {
    fontSize: 13,
    color: PRIMARY_GREEN,
    fontWeight: '600',
    fontStyle: 'italic',
  },
  voiceMessageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chatRightMeta: {
    alignItems: 'flex-end',
    gap: 6,
  },
  chatTimeText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  chatUnreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: PRIMARY_GREEN,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  chatUnreadBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  chatUnreadBadgeUnavailable: {
    backgroundColor: '#B91C1C',
  },
  emptyChatState: {
    alignItems: 'center',
    paddingVertical: 34,
    paddingHorizontal: 20,
    borderRadius: 18,
    backgroundColor: '#F7FAF6',
    borderWidth: 1,
    borderColor: '#E1EBDD',
  },
  emptyChatTitle: {
    color: '#1D281F',
    fontSize: 16,
    fontWeight: '700',
  },
  emptyChatText: {
    color: '#7F8B82',
    fontSize: 13,
    marginTop: 6,
  },
  chatCardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 14,
  },
  chatAvatarWrapper: {
    position: 'relative',
  },
  chatAvatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E2E8F0',
  },
  chatOnlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: PRIMARY_GREEN,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  chatInfoContent: {
    flex: 1,
    gap: 4,
  },
  chatTopLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chatNameText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  chatBottomLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  chatMessageSnippetText: {
    fontSize: 13,
    color: '#64748B',
    flex: 1,
  },
  unreadBadgePill: {
    backgroundColor: PRIMARY_GREEN,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  unreadBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  topHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    gap: 12,
  },
  topHeaderTitle: {
    flexShrink: 1,
  },
  invitationBellButton: {
    width: 40,
    height: 40,
    marginLeft: 'auto',
    alignItems: 'center',
    justifyContent: 'center',
  },
  invitationNotificationBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  invitationNotificationBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 90,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  viewAllText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  circlesScrollContainer: {
    gap: 16,
    paddingBottom: 16,
  },
  circleItemWrapper: {
    alignItems: 'center',
    width: 74,
  },
  avatarCircleFrame: {
    width: 68,
    height: 68,
    borderRadius: 34,
    overflow: 'hidden',
    backgroundColor: '#E2E8F0',
    position: 'relative',
    marginBottom: 6,
  },
  avatarCircleFrameActive: {
    borderWidth: 2,
    borderColor: PRIMARY_GREEN,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  comingSoonOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  comingSoonOverlayText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  avatarLabelText: {
    fontSize: 12,
    color: '#475569',
    textAlign: 'center',
    fontWeight: '500',
  },
  activeUnderlineBar: {
    width: 40,
    height: 2,
    backgroundColor: PRIMARY_GREEN,
    borderRadius: 1,
    marginTop: 4,
  },
  subNavTabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF3F6',
    borderRadius: 24,
    marginBottom: 18,
    padding: 4,
    width: '100%',
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minWidth: 0,
    paddingVertical: 10,
    paddingHorizontal: 2,
    borderRadius: 20,
  },
  tabBtnActive: {
    backgroundColor: PRIMARY_GREEN,
  },
  tabBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    textAlign: 'center',
    flexShrink: 1,
  },
  tabBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  badgeCountPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 10,
    flexShrink: 0,
  },
  badgeCountPillActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  badgeCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  badgeCountTextActive: {
    color: '#FFFFFF',
  },
  activeTabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: PRIMARY_GREEN,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  feedListContainer: {
    gap: 16,
    marginBottom: 20,
  },
  createPostCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  createPostHeading: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
  },
  postCommunityPicker: {
    gap: 8,
    marginBottom: 10,
  },
  postCommunityOption: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
  },
  postCommunityOptionActive: {
    backgroundColor: '#E8F5E6',
  },
  postCommunityOptionText: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '600',
  },
  postCommunityOptionTextActive: {
    color: PRIMARY_GREEN,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 12,
    marginTop: 8,
  },
  emptyStateContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  emptyStateText: {
    color: '#64748B',
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 18,
  },
  retryButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#E8F5E6',
  },
  retryButtonText: {
    color: PRIMARY_GREEN,
    fontSize: 12,
    fontWeight: '700',
  },
  createPostInput: {
    minHeight: 72,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#0F172A',
    fontSize: 13,
    textAlignVertical: 'top',
  },
  createPostFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  postCharacterCount: {
    color: '#94A3B8',
    fontSize: 11,
  },
  publishPostButton: {
    minWidth: 74,
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PRIMARY_GREEN,
  },
  publishPostButtonDisabled: {
    backgroundColor: '#CBD5E1',
  },
  publishPostText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  feedPostCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  postUserHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  userAvatarImage: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  userAvatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  userMetaGroup: {
    flex: 1,
    gap: 2,
  },
  userNameText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  postTimestampText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  threeDotsBtn: {
    padding: 4,
  },
  postTitleText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  postBodyText: {
    fontSize: 13,
    lineHeight: 19,
    color: '#64748B',
  },
  sliderOuterFrame: {
    height: 240,
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 10,
    marginBottom: 12,
    position: 'relative',
    backgroundColor: '#E2E8F0',
  },
  largeSliderImage: {
    width: CARD_WIDTH - 32,
    height: 240,
  },
  sliderDotsOverlay: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  sliderDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  sliderDotActive: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  postActionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    marginTop: 4,
  },
  actionItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  actionItemText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  actionItemTextLiked: {
    color: '#EF4444',
  },
  myCommunitiesCard: {
    flex: 1.6,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'space-between',
    minHeight: 125,
  },
  newUpdatesBadge: {
    backgroundColor: '#FEF08A',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  newUpdatesBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#854D0E',
  },
  myCommTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  myCommSubtitle: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  cardArrowWrapper: {
    alignSelf: 'flex-end',
    marginTop: 8,
  },
  createCommunityFab: {
    position: 'absolute',
    right: 20,
    bottom: 96,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: PRIMARY_GREEN,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#1F5130',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.24,
    shadowRadius: 7,
  },
  recommendedTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },
  communitySearchBar: { height: 46, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#DDE8DE', borderRadius: 12, paddingHorizontal: 12, marginTop: 10, marginBottom: 14, backgroundColor: '#FFFFFF' },
  communitySearchInput: { flex: 1, height: '100%', color: '#252A2D', fontSize: 14, marginLeft: 8, paddingVertical: 0 },
  recommendedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  cardImageFrame: {
    height: 185,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 12,
    backgroundColor: '#E2E8F0',
  },
  cardHeroImage: {
    width: '100%',
    height: '100%',
  },
  publicGlassTag: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
  },
  glassTagText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  dotsPaginationRow: {
    position: 'absolute',
    bottom: 12,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  dotActive: {
    backgroundColor: '#FFFFFF',
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  cardContentBox: {
    gap: 8,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heartBtn: {
    padding: 2,
  },
  communityCardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
  },
  communityChatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#EFF8ED',
  },
  communityChatText: {
    color: PRIMARY_GREEN,
    fontSize: 12,
    fontWeight: '700',
  },
  cardStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 30,
  },
  statGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  shareGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  shareText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
});

export default CommunityScreen;
