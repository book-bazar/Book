import React, { useCallback, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppTextInput as TextInput } from '../../components/AppTextInput';
import { AppText as Text } from '../../components/AppText';
import { showAppAlert } from '../../components/AppAlert';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useFocusEffect } from '@react-navigation/native';
import { useStatusBar } from '../../hooks/useStatusBar';
import {
  getCommunityJoinRequests,
  getCommunityById,
  inviteCommunityMember,
  joinCommunity,
  requestToJoinCommunity,
  reviewCommunityJoinRequest,
} from '../../services/api';

const PRIMARY_GREEN = '#54AE44';
const ArrowIcon = ({ color = '#FFFFFF' }) => (
  <Svg width={25} height={25} viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const SearchIcon = ({ color = '#FFFFFF' }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path d="m21 21-4.35-4.35m2.35-5.15a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

const PeopleIcon = () => (
  <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
    <Path d="M16 20v-1.5a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V20m7-9a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm6-5a3 3 0 0 1 0 6m2 8v-1.5a4 4 0 0 0-3-3.87" stroke="#5B6168" strokeWidth={1.7} strokeLinecap="round" />
  </Svg>
);

const CommunityDetailsScreen = ({ navigation, route }) => {
  useStatusBar('dark-content', '#FFFFFF');
  const [activeTab, setActiveTab] = useState('news');
  const [community, setCommunity] = useState(null);
  const [memberSearchText, setMemberSearchText] = useState('');
  const [inviteUsername, setInviteUsername] = useState('');
  const [joinRequests, setJoinRequests] = useState([]);
  const [joinRequestsError, setJoinRequestsError] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const communityId = route?.params?.community?.id;

  const loadCommunity = useCallback(async () => {
    if (!communityId) {
      setError('Community information is unavailable.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      const response = await getCommunityById(communityId, token);
      if (!response?.data) {
        throw new Error('The server did not return this community.');
      }
      setCommunity(response.data);
      if (response.data.isCreator && response.data.type === 'private') {
        try {
          const requestsResponse = await getCommunityJoinRequests(token, communityId);
          setJoinRequests(Array.isArray(requestsResponse?.data) ? requestsResponse.data : []);
          setJoinRequestsError('');
        } catch (requestError) {
          setJoinRequestsError(requestError.message || 'Unable to load join requests.');
        }
      } else {
        setJoinRequests([]);
        setJoinRequestsError('');
      }
    } catch (loadError) {
      setError(loadError.message || 'Unable to load community.');
    } finally {
      setLoading(false);
    }
  }, [communityId]);

  useFocusEffect(useCallback(() => {
    loadCommunity();
  }, [loadCommunity]));

  const filteredMembers = useMemo(
    () => (Array.isArray(community?.members) ? community.members : []).filter(member =>
      (member.name || '').toLowerCase().includes(memberSearchText.trim().toLowerCase())
    ),
    [community?.members, memberSearchText]
  );
  const memberCount = community?.memberCount ?? community?.members?.length ?? 0;

  const handleJoinCommunity = async () => {
    if (actionBusy) return;
    setActionBusy(true);
    setActionMessage('');
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) throw new Error('Sign in to join a community.');
      const response = await joinCommunity(token, community.id);
      setCommunity(response.data);
      setActionMessage('You joined this community.');
    } catch (actionError) {
      setActionMessage(actionError.message || 'Unable to join this community.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRequestToJoin = async () => {
    if (actionBusy) return;
    setActionBusy(true);
    setActionMessage('');
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) throw new Error('Sign in to request to join this community.');
      await requestToJoinCommunity(token, community.id);
      setCommunity(current => ({ ...current, hasJoinRequest: true }));
      setActionMessage('Your request was sent to the community creator.');
    } catch (actionError) {
      setActionMessage(actionError.message || 'Unable to send your join request.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleReviewJoinRequest = async (request, decision) => {
    if (actionBusy) return;
    setActionBusy(true);
    setJoinRequestsError('');
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) throw new Error('Sign in to review join requests.');
      await reviewCommunityJoinRequest(token, community.id, request.id, decision);
      setJoinRequests(current => current.filter(item => item.id !== request.id));
      if (decision === 'approve') await loadCommunity();
      else {
        setCommunity(current => ({
          ...current,
          pendingJoinRequestCount: Math.max(0, (current.pendingJoinRequestCount || 0) - 1),
        }));
      }
    } catch (reviewError) {
      setJoinRequestsError(reviewError.message || 'Unable to review this join request.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleInviteMember = async () => {
    const username = inviteUsername.trim().replace(/^@/, '');
    if (!username || actionBusy) return;
    setActionBusy(true);
    setActionMessage('');
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) throw new Error('Sign in to invite someone.');
      await inviteCommunityMember(token, community.id, username);
      setInviteUsername('');
      setActionMessage(`Invitation sent to @${username}.`);
    } catch (actionError) {
      if (actionError.status === 404 && actionError.message?.includes('No user was found')) {
        showAppAlert('User not found', `We couldn't find a user with the username @${username}.`);
      } else {
        setActionMessage(actionError.message || 'Unable to send the invitation.');
      }
    } finally {
      setActionBusy(false);
    }
  };

  if (loading || error || !community) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.statusContainer}>
          <Text style={styles.statusText}>{loading ? 'Loading community…' : error}</Text>
          {!loading && error ? (
            <TouchableOpacity onPress={loadCommunity} style={styles.retryButton}>
              <Text style={styles.retryText}>Try again</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.navigationHeader}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <ArrowIcon color="#17231B" />
        </TouchableOpacity>
        <Text numberOfLines={1} style={styles.navigationTitle}>{community.name}</Text>
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            {community.image ? <Image source={{ uri: community.image }} style={styles.heroImage} /> : null}
            <View style={styles.heroShade} />
            {community.type ? (
              <View style={styles.publicTag}><Text style={styles.publicTagText}>{community.type}</Text></View>
            ) : null}
          </View>

          <View style={styles.detailsBody}>
            <View style={styles.titleRow}>
              <View>
                <Text style={styles.communityTitle}>{community.name}</Text>
                <View style={styles.statsRow}>
                  <PeopleIcon />
                  <Text style={styles.statsText}>{memberCount}</Text>
                </View>
              </View>
              {!community.isMember && community.type === 'public' ? (
                <TouchableOpacity
                  style={styles.openChatButton}
                  onPress={handleJoinCommunity}
                  disabled={actionBusy}
                  activeOpacity={0.8}>
                  <Text style={styles.openChatText}>{actionBusy ? 'Joining…' : 'Join'}</Text>
                </TouchableOpacity>
              ) : null}
              {!community.isMember && community.type === 'private' && !community.isCreator ? (
                <TouchableOpacity
                  style={[styles.openChatButton, community.hasJoinRequest && styles.pendingRequestButton]}
                  onPress={handleRequestToJoin}
                  disabled={actionBusy || community.hasJoinRequest}
                  activeOpacity={0.8}>
                  <Text style={[styles.openChatText, community.hasJoinRequest && styles.pendingRequestText]}>
                    {community.hasJoinRequest ? 'Requested' : actionBusy ? 'Sending…' : 'Request to join'}
                  </Text>
                </TouchableOpacity>
              ) : null}
              {(community.type !== 'private' || community.isMember) && community.status !== 'pending' && community.status !== 'rejected' && community.chat?.available !== false ? (
                <TouchableOpacity
                  style={styles.openChatButton}
                  accessibilityRole="button"
                  onPress={() => navigation.navigate('CommunityChat', {
                    chat: {
                      id: community.chat?.id || community.id,
                      name: community.name,
                      avatar: community.image,
                    },
                  })}
                  activeOpacity={0.8}>
                  <Text style={styles.openChatText}>Open chat</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {community.description ? (
              <Text style={styles.communityDescription}>{community.description}</Text>
            ) : null}
            {actionMessage ? <Text style={styles.actionMessage}>{actionMessage}</Text> : null}

            {!community.isMember && community.type === 'private' ? (
              <View style={styles.privateCommunityNotice}>
                <Text style={styles.privateCommunityTitle}>Private community</Text>
                <Text style={styles.privateCommunityText}>
                  {community.hasJoinRequest
                    ? 'Your request is waiting for the creator to review it. Posts and chat stay hidden until you are accepted.'
                    : 'Request to join to see posts and chat. The creator must accept your request first.'}
                </Text>
              </View>
            ) : null}

            {community.isMember ? (
            <View style={styles.tabs}>
              <TouchableOpacity style={styles.tab} onPress={() => setActiveTab('news')}>
                <Text style={[styles.tabText, activeTab === 'news' && styles.activeTabText]}>Community Post</Text>
                {activeTab === 'news' && <View style={styles.activeIndicator} />}
              </TouchableOpacity>
              <TouchableOpacity style={styles.tab} onPress={() => setActiveTab('members')}>
                <Text style={[styles.tabText, activeTab === 'members' && styles.activeTabText]}>Members</Text>
                {activeTab === 'members' && <View style={styles.activeIndicator} />}
              </TouchableOpacity>
              {community.isCreator && community.type === 'private' ? (
                <TouchableOpacity style={styles.tab} onPress={() => setActiveTab('requests')}>
                  <Text style={[styles.tabText, activeTab === 'requests' && styles.activeTabText]}>
                    Requests{community.pendingJoinRequestCount ? ` (${community.pendingJoinRequestCount})` : ''}
                  </Text>
                  {activeTab === 'requests' && <View style={styles.activeIndicator} />}
                </TouchableOpacity>
              ) : null}
            </View>
            ) : null}

            {community.isMember && activeTab === 'news' ? (
              <View style={styles.newsContent}>
                {(community.posts || []).length ? (
                  community.posts.map(post => <PostCard key={post.id} post={post} />)
                ) : (
                  <Text style={styles.statusText}>No posts have been shared yet.</Text>
                )}
              </View>
            ) : community.isMember && activeTab === 'members' ? (
              <View style={styles.membersContent}>
                {community.isMember ? (
                  <View style={styles.inviteBox}>
                    <Text style={styles.inviteTitle}>Invite someone</Text>
                    <View style={styles.inviteRow}>
                      <TextInput
                        style={styles.memberSearchInput}
                        value={inviteUsername}
                        onChangeText={setInviteUsername}
                        placeholder="Enter their username"
                        placeholderTextColor="#94A3B8"
                        autoCapitalize="none"
                      />
                      <TouchableOpacity
                        style={[styles.inviteButton, (!inviteUsername.trim() || actionBusy) && styles.disabledButton]}
                        onPress={handleInviteMember}
                        disabled={!inviteUsername.trim() || actionBusy}
                        activeOpacity={0.8}>
                        <Text style={styles.inviteButtonText}>{actionBusy ? 'Sending…' : 'Invite'}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : null}
                <View style={styles.memberSearchBar}>
                  <SearchIcon color="#64748B" />
                  <TextInput
                    style={styles.memberSearchInput}
                    value={memberSearchText}
                    onChangeText={setMemberSearchText}
                    placeholder="Search members"
                    placeholderTextColor="#94A3B8"
                  />
                </View>
                {filteredMembers.length ? filteredMembers.map(member => (
                  <MemberRow
                    key={member.id}
                    name={member.name}
                    role={member.id === community.creatorId ? 'Creator' : undefined}
                    avatar={member.avatar}
                  />
                )) : <Text style={styles.statusText}>No members found.</Text>}
              </View>
            ) : community.isCreator && activeTab === 'requests' ? (
              <View style={styles.membersContent}>
                {joinRequestsError ? (
                  <View>
                    <Text style={styles.statusText}>{joinRequestsError}</Text>
                    <TouchableOpacity onPress={loadCommunity} style={styles.retryButton}>
                      <Text style={styles.retryText}>Try again</Text>
                    </TouchableOpacity>
                  </View>
                ) : joinRequests.length ? joinRequests.map(request => (
                  <View key={request.id} style={styles.joinRequestRow}>
                    <View style={styles.joinRequestInfo}>
                      <Text style={styles.memberName}>{request.name}</Text>
                      <Text style={styles.memberRole}>@{request.username}</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.approveRequestButton}
                      onPress={() => handleReviewJoinRequest(request, 'approve')}
                      disabled={actionBusy}
                      activeOpacity={0.8}>
                      <Text style={styles.approveRequestText}>Accept</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.rejectRequestButton}
                      onPress={() => handleReviewJoinRequest(request, 'reject')}
                      disabled={actionBusy}
                      activeOpacity={0.8}>
                      <Text style={styles.rejectRequestText}>Decline</Text>
                    </TouchableOpacity>
                  </View>
                )) : <Text style={styles.statusText}>No pending join requests.</Text>}
              </View>
            ) : null}
          </View>
      </ScrollView>
          {community.isMember && activeTab === 'news' && (
            <TouchableOpacity style={styles.composeButton} onPress={() => navigation.navigate('CreatePost', { communityId: community.id, communityName: community.name })} activeOpacity={0.85}>
              <Text style={styles.composePlus}>+</Text>
            </TouchableOpacity>
          )}
    </SafeAreaView>
  );
};

const PostCard = ({ post }) => (
  <View style={styles.postCard}>
    <View style={styles.postHeader}>
      {post.author?.avatar ? <Image source={{ uri: post.author.avatar }} style={styles.postAvatar} /> : null}
      <View>
        {post.author?.name ? <Text style={styles.postAuthor}>{post.author.name}</Text> : null}
        {post.createdAt ? <Text style={styles.postDate}>{new Date(post.createdAt).toLocaleString()}</Text> : null}
      </View>
    </View>
    {post.text ? <Text style={styles.postTitle}>{post.text}</Text> : null}
    {post.image ? <Image source={{ uri: post.image }} style={styles.uploadedPostImage} /> : null}
  </View>
);

const MemberRow = ({ name, role, avatar }) => (
  <View style={styles.memberRow}>
    {avatar ? <Image source={{ uri: avatar }} style={styles.memberAvatar} /> : null}
    <View style={styles.memberInfo}>
      <Text style={styles.memberName}>{name}</Text>
      {role ? <Text style={styles.memberRole}>{role}</Text> : null}
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  navigationHeader: { height: 50, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F5F9FD', borderBottomWidth: 1, borderBottomColor: '#E3EAF1' },
  backButton: { width: 40, height: 44, justifyContent: 'center', alignItems: 'flex-start' },
  navigationTitle: { position: 'absolute', left: 58, right: 58, textAlign: 'center', color: '#3F9D45', fontSize: 15, fontWeight: '700' },
  headerSpacer: { width: 40, height: 44 },
  statusContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  statusText: { color: '#64748B', fontSize: 13, textAlign: 'center', paddingVertical: 18 },
  retryButton: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, backgroundColor: '#E8F5E6' },
  retryText: { color: PRIMARY_GREEN, fontSize: 12, fontWeight: '700' },
  hero: { height: 184, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, overflow: 'hidden', backgroundColor: '#1B2623' },
  heroImage: { width: '100%', height: '100%' },
  heroShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0, 0, 0, 0.28)' },
  publicTag: { position: 'absolute', bottom: 17, left: 28, backgroundColor: 'rgba(255,255,255,0.75)', borderRadius: 3, paddingHorizontal: 13, paddingVertical: 4 },
  publicTagText: { color: '#4E5552', fontSize: 11 },
  detailsBody: { flex: 1 },
  titleRow: { paddingHorizontal: 16, paddingTop: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  openChatButton: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, backgroundColor: '#EFF8ED' },
  openChatText: { color: PRIMARY_GREEN, fontSize: 12, fontWeight: '700' },
  actionMessage: { color: PRIMARY_GREEN, fontSize: 13, paddingHorizontal: 16, paddingTop: 10 },
  pendingRequestButton: { backgroundColor: '#F1F5F9' },
  pendingRequestText: { color: '#64748B' },
  privateCommunityNotice: { margin: 16, padding: 18, borderRadius: 14, backgroundColor: '#F4F8F2', borderWidth: 1, borderColor: '#E2EBDD' },
  privateCommunityTitle: { color: '#263C30', fontSize: 15, fontWeight: '700', marginBottom: 6 },
  privateCommunityText: { color: '#64748B', fontSize: 13, lineHeight: 19 },
  communityTitle: { color: '#252A2D', fontSize: 16, fontWeight: '700' },
  communityDescription: { color: '#73797C', fontSize: 13, lineHeight: 19, paddingHorizontal: 16, paddingTop: 12 },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 11 },
  statsText: { color: '#73797C', fontSize: 13 },
  tabs: { flexDirection: 'row', marginTop: 58, borderBottomWidth: 1, borderBottomColor: '#E2E4E3' },
  tab: { flex: 1, alignItems: 'center', height: 42 },
  tabText: { color: '#303638', fontSize: 14, fontWeight: '600' },
  activeTabText: { color: PRIMARY_GREEN },
  activeIndicator: { position: 'absolute', bottom: -1, width: '100%', height: 3, backgroundColor: PRIMARY_GREEN },
  newsContent: { padding: 11 },
  postCard: { borderWidth: 1, borderColor: '#E6E8E7', borderRadius: 2, padding: 12, marginBottom: 9 },
  postHeader: { flexDirection: 'row', alignItems: 'center' },
  postAvatar: { width: 38, height: 38, borderRadius: 5, marginRight: 9 },
  postAuthor: { color: '#404548', fontSize: 14, fontWeight: '700' },
  postDate: { color: '#9A9FA1', fontSize: 11, marginTop: 3 },
  postTitle: { color: '#464B4D', fontSize: 14, fontWeight: '700', marginTop: 15 },
  uploadedPostImage: { width: '100%', height: 180, borderRadius: 8, marginTop: 12 },
  composeButton: { position: 'absolute', right: 20, bottom: 24, width: 54, height: 54, borderRadius: 12, backgroundColor: PRIMARY_GREEN, justifyContent: 'center', alignItems: 'center', elevation: 5, shadowColor: '#000000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.2, shadowRadius: 5 },
  composePlus: { color: '#FFFFFF', fontSize: 41, lineHeight: 45, fontWeight: '300' },
  membersContent: { paddingHorizontal: 16, paddingTop: 14 },
  inviteBox: { padding: 12, marginBottom: 14, borderRadius: 12, backgroundColor: '#F4F8F2' },
  inviteTitle: { color: '#252A2D', fontSize: 14, fontWeight: '700', marginBottom: 8 },
  inviteRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  inviteButton: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: PRIMARY_GREEN },
  inviteButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  disabledButton: { opacity: 0.55 },
  joinRequestRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E4E6E5' },
  joinRequestInfo: { flex: 1 },
  approveRequestButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, backgroundColor: PRIMARY_GREEN },
  approveRequestText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  rejectRequestButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, backgroundColor: '#F1F5F9' },
  rejectRequestText: { color: '#475569', fontSize: 12, fontWeight: '700' },
  memberSearchBar: { height: 46, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#DDE8DE', borderRadius: 12, paddingHorizontal: 12, marginBottom: 12, backgroundColor: '#FFFFFF', shadowColor: '#1D281F', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  memberSearchInput: { flex: 1, height: '100%', color: '#252A2D', fontSize: 14, marginLeft: 8, paddingVertical: 0 },
  memberRow: { minHeight: 72, borderBottomWidth: 1, borderBottomColor: '#E4E6E5', flexDirection: 'row', paddingVertical: 10 },
  memberAvatar: { width: 42, height: 42, borderRadius: 21, marginRight: 11 },
  memberInfo: { flex: 1 },
  memberName: { color: '#444A4D', fontSize: 15, fontWeight: '700', marginTop: 2 },
  memberRole: { color: '#92979A', fontSize: 11, marginTop: 3 },
});

export default CommunityDetailsScreen;
