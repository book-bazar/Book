import React, { useCallback, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useFocusEffect } from '@react-navigation/native';
import { AppText as Text } from '../../components/AppText';
import { useStatusBar } from '../../hooks/useStatusBar';
import { getCommunityChatDetails } from '../../services/api';

const GREEN = '#3F914D';

const ArrowIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path
      d="m15 18-6-6 6-6"
      stroke="#2F7747"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const CommunityChatDetailsScreen = ({ navigation, route }) => {
  useStatusBar('dark-content', '#F5F7F3');
  const community = route?.params?.community || {};
  const communityId = community.id;
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDetails = useCallback(async () => {
    if (!communityId) {
      setError('Community information is unavailable.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      if (!token) throw new Error('Sign in to view community details.');
      const response = await getCommunityChatDetails(token, communityId);
      if (!response?.data || !Array.isArray(response.data.members)) {
        throw new Error('The server returned invalid community details.');
      }
      const knownMembers = Array.isArray(community.members) ? community.members : [];
      setDetails({
        ...response.data,
        members: response.data.members.map((member, index) => ({
          ...member,
          name: member.name ||
            knownMembers.find(knownMember => knownMember.id === member.id)?.name ||
            knownMembers[index]?.name ||
            '',
        })),
        memberCount: response.data.members.length,
      });
    } catch (loadError) {
      setError(loadError.message || 'Unable to load community details.');
    } finally {
      setLoading(false);
    }
  }, [community.members, communityId]);

  useFocusEffect(useCallback(() => {
    loadDetails();
  }, [loadDetails]));

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F7F3" />
      <View style={styles.topBar}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Go back to community chat"
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          activeOpacity={0.8}>
          <ArrowIcon />
        </TouchableOpacity>
        <View style={styles.topBarCopy}>
          <Text style={styles.topBarEyebrow}>YOUR SPACE</Text>
          <Text style={styles.topBarTitle}>Community info</Text>
        </View>
        <View style={styles.topBarSpacer} />
      </View>

      {loading ? (
        <View style={styles.stateContainer}>
          <ActivityIndicator color={GREEN} size="large" />
          <Text style={styles.stateText}>Loading community details…</Text>
        </View>
      ) : error ? (
        <View style={styles.stateContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={loadDetails}
            style={styles.retryButton}
            activeOpacity={0.8}>
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : details ? (
        <ScrollView contentContainerStyle={styles.content}>
          <LinearGradient
            colors={['#1E5637', '#2F7747', '#438A51']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}>
            <View style={styles.heroGlow} />
            <View style={styles.heroTopLine}>
              <View style={styles.communityTag}>
                <View style={styles.liveDot} />
                <Text style={styles.communityTagText}>BOOKBAZAR COMMUNITY</Text>
              </View>
              <View style={styles.heroMark}>
                <Text style={styles.heroMarkText}>B</Text>
              </View>
            </View>

            <View style={styles.heroMain}>
              {details.image ? (
                <View style={styles.communityImageFrame}>
                  <Image source={{ uri: details.image }} style={styles.communityImage} />
                </View>
              ) : (
                <View style={styles.imageFallback}>
                  <Text style={styles.imageFallbackText}>
                    {(details.name || 'C').trim().charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={styles.heroText}>
                <Text style={styles.communityName} numberOfLines={2}>{details.name}</Text>
                {details.description ? (
                  <Text style={styles.description} numberOfLines={3}>{details.description}</Text>
                ) : (
                  <Text style={styles.descriptionMuted}>A place to share ideas and stories.</Text>
                )}
              </View>
            </View>

            <View style={styles.heroDivider} />
            <View style={styles.heroFooter}>
              <View style={styles.memberCountIcon}>
                <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M16 20v-1.5a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V20m7-9a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm6-5a3 3 0 0 1 0 6m2 8v-1.5a4 4 0 0 0-3-3.87"
                    stroke="#D9F1DA"
                    strokeWidth={1.7}
                    strokeLinecap="round"
                  />
                </Svg>
              </View>
              <Text style={styles.memberCount}>
                {details.memberCount} {details.memberCount === 1 ? 'member' : 'members'}
              </Text>
              <View style={styles.memberCountSpacer} />
              <Text style={styles.heroFooterHint}>Community details</Text>
            </View>
          </LinearGradient>

          <View style={styles.membersCard}>
            <View style={styles.membersHeader}>
              <View>
                <Text style={styles.membersTitle}>People</Text>
                <Text style={styles.membersSubtitle}>The readers in this community</Text>
              </View>
              <View style={styles.membersCountPill}>
                <Text style={styles.membersCount}>{details.memberCount}</Text>
              </View>
            </View>
            <View style={styles.memberList}>
              {details.members.length ? details.members.map((member, index) => (
                <View
                  key={`${member.name}-${index}`}
                  style={[
                    styles.memberRow,
                    index === details.members.length - 1 && styles.memberRowLast,
                  ]}>
                  <View style={styles.memberAvatar}>
                    <Text style={styles.memberInitial}>
                      {(member.name || '?').trim().charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.memberCopy}>
                    <Text style={styles.username}>
                      {member.name || 'Name unavailable'}
                    </Text>
                    <Text style={[
                      styles.memberLabel,
                      member.isCreator && styles.creatorLabel,
                    ]}>
                      {member.isCreator ? 'Community admin' : 'Community member'}
                    </Text>
                  </View>
                  {member.isCreator ? (
                    <View style={styles.creatorBadge}>
                      <Text style={styles.creatorBadgeText}>CREATOR</Text>
                    </View>
                  ) : null}
                </View>
              )) : (
                <Text style={styles.emptyText}>This community has no members yet.</Text>
              )}
            </View>
          </View>
        </ScrollView>
      ) : null}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F6F2' },
  topBar: {
    minHeight: 68,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4F6F2',
  },
  backButton: {
    width: 46,
    height: 46,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7ECE5',
    shadowColor: '#23352A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  topBarCopy: { flex: 1, marginLeft: 14 },
  topBarEyebrow: { color: GREEN, fontSize: 9, fontWeight: '800', letterSpacing: 1.4 },
  topBarTitle: { color: '#24352A', fontSize: 18, fontWeight: '800', marginTop: 2 },
  topBarSpacer: { width: 42 },
  content: { paddingHorizontal: 17, paddingTop: 10, paddingBottom: 34 },
  heroCard: {
    overflow: 'hidden',
    borderRadius: 26,
    paddingHorizontal: 21,
    paddingTop: 19,
    paddingBottom: 16,
    shadowColor: '#1F5737',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 17,
    elevation: 7,
  },
  heroGlow: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    top: -98,
    right: -45,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  heroTopLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  communityTag: {
    minHeight: 27,
    borderRadius: 14,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.13)',
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#C5F28A', marginRight: 7 },
  communityTagText: { color: '#E0F0E2', fontSize: 9, fontWeight: '800', letterSpacing: 0.9 },
  heroMark: {
    width: 30,
    height: 30,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroMarkText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  heroMain: { flexDirection: 'row', alignItems: 'center', marginTop: 23 },
  communityImageFrame: {
    width: 82,
    height: 82,
    borderRadius: 25,
    padding: 3,
    backgroundColor: 'rgba(255,255,255,0.32)',
    marginRight: 15,
  },
  communityImage: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
    backgroundColor: '#E8F0E5',
  },
  imageFallback: {
    width: 82,
    height: 82,
    borderRadius: 25,
    backgroundColor: '#D8E9D3',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 15,
  },
  imageFallbackText: { color: GREEN, fontSize: 32, fontWeight: '800' },
  heroText: { flex: 1 },
  communityName: { color: '#FFFFFF', fontSize: 21, lineHeight: 26, fontWeight: '800' },
  description: { color: '#E1EEE2', fontSize: 12, lineHeight: 18, marginTop: 5 },
  descriptionMuted: { color: '#C9DDCC', fontSize: 12, lineHeight: 18, marginTop: 5 },
  heroDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.18)', marginTop: 20 },
  heroFooter: { flexDirection: 'row', alignItems: 'center', marginTop: 13 },
  memberCountIcon: {
    width: 29,
    height: 29,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    marginRight: 9,
  },
  memberCount: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  memberCountSpacer: { flex: 1 },
  heroFooterHint: { color: '#D3E5D5', fontSize: 10, fontWeight: '600' },
  membersCard: {
    marginTop: 18,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    paddingTop: 19,
    paddingBottom: 4,
    shadowColor: '#26352A',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.07,
    shadowRadius: 15,
    elevation: 3,
  },
  membersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 19,
    paddingBottom: 15,
  },
  membersTitle: { color: '#25352A', fontSize: 17, fontWeight: '800' },
  membersSubtitle: { color: '#8A968C', fontSize: 11, marginTop: 3 },
  membersCountPill: {
    minWidth: 38,
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#EDF5EA',
  },
  membersCount: { color: GREEN, fontSize: 12, fontWeight: '800' },
  memberList: {
    overflow: 'hidden',
    borderBottomLeftRadius: 23,
    borderBottomRightRadius: 23,
  },
  memberRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 19,
  },
  memberRowLast: { borderBottomWidth: 0 },
  memberCopy: {
    flex: 1,
    minHeight: 72,
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E9EEE8',
  },
  memberAvatar: {
    width: 43,
    height: 43,
    borderRadius: 16,
    backgroundColor: '#EAF3E7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  memberInitial: { color: GREEN, fontSize: 16, fontWeight: '800' },
  username: { color: '#29372D', fontSize: 14, fontWeight: '700' },
  memberLabel: { color: '#98A198', fontSize: 10, marginTop: 3 },
  creatorLabel: { color: GREEN, fontWeight: '700' },
  creatorBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#EDF5EA',
    marginLeft: 10,
  },
  creatorBadgeText: { color: GREEN, fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  emptyText: { color: '#768178', textAlign: 'center', paddingHorizontal: 20, paddingVertical: 27 },
  stateContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  stateText: { color: '#718075', marginTop: 12, fontSize: 14 },
  errorText: { color: '#A3453E', textAlign: 'center', fontSize: 14, lineHeight: 21 },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: GREEN,
  },
  retryText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});

export default CommunityChatDetailsScreen;
