import React, { useCallback, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image, ScrollView, StatusBar, StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppTextInput as TextInput } from '../../components/AppTextInput';
import { AppText as Text } from '../../components/AppText';
import ScreenHeaderTitle from '../../components/ScreenHeaderTitle';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useFocusEffect } from '@react-navigation/native';
import { useStatusBar } from '../../hooks/useStatusBar';
import { getCommunities } from '../../services/api';

const PRIMARY_GREEN = '#54AE44';

const BackIcon = () => (
  <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
    <Path d="M15 18l-6-6 6-6" stroke="#0F172A" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const SearchIcon = () => (
  <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
    <Path d="m21 21-4.35-4.35m2.35-5.15a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z" stroke="#64748B" strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);

const RecommendedCommunitiesScreen = ({ navigation }) => {
  useStatusBar('dark-content');
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchText, setSearchText] = useState('');
  const filteredCommunities = communities.filter(community => (
    `${community.name || ''} ${community.description || ''}`
      .toLowerCase()
      .includes(searchText.trim().toLowerCase())
  ));

  const loadCommunities = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = await AsyncStorage.getItem('@bookbazar/auth-token');
      const response = await getCommunities(token);
      if (!Array.isArray(response?.data)) {
        throw new Error('The server returned an invalid communities response.');
      }
      setCommunities(response.data);
    } catch (loadError) {
      setError(loadError.message || 'Unable to load communities.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCommunities();
    }, [loadCommunities])
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <BackIcon />
        </TouchableOpacity>
        <ScreenHeaderTitle style={styles.headerTitle}>Communities</ScreenHeaderTitle>
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.intro}>Discover communities you may enjoy</Text>
        <View style={styles.searchBar}>
          <SearchIcon />
          <TextInput
            style={styles.searchInput}
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Search communities"
            placeholderTextColor="#94A3B8"
            returnKeyType="search"
          />
        </View>
        {loading ? <Text style={styles.statusText}>Loading communities…</Text> : null}
        {!loading && error ? (
          <View>
            <Text style={styles.statusText}>{error}</Text>
            <TouchableOpacity onPress={loadCommunities} style={styles.retryButton}>
              <Text style={styles.openText}>Try again</Text>
            </TouchableOpacity>
          </View>
        ) : null}
        {!loading && !error && communities.length === 0 ? (
          <Text style={styles.statusText}>No communities are available yet.</Text>
        ) : null}
        {!loading && !error && communities.length > 0 && filteredCommunities.length === 0 ? (
          <Text style={styles.statusText}>No communities match your search.</Text>
        ) : null}
        {!loading && !error && filteredCommunities.map(community => (
          <TouchableOpacity
            key={community.id}
            style={styles.communityCard}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('CommunityDetails', {
              community: {
                ...community,
                image: community.image || community.imageUrl,
              },
            })}>
            <View style={styles.imageFrame}>
              {(community.image || community.imageUrl) ? (
                <Image source={{ uri: community.image || community.imageUrl }} style={styles.communityImage} />
              ) : null}
            </View>
            <View style={styles.cardInfo}>
              <Text style={styles.communityName}>{community.name}</Text>
              {community.description ? <Text style={styles.communityMeta}>{community.description}</Text> : null}
              <Text style={styles.communityMeta}>
                {Number(community.memberCount ?? community.members?.length ?? 0)} members
                {community.type ? `  •  ${community.type} community` : ''}
              </Text>
              <Text style={styles.openText}>View community  ›</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { height: 58, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  backButton: { width: 36, height: 36, justifyContent: 'center' },
  headerTitle: { flexShrink: 1 },
  headerSpacer: { width: 36 },
  content: { padding: 20, paddingBottom: 30 },
  intro: { color: '#64748B', fontSize: 12, marginBottom: 14 },
  searchBar: { height: 46, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#DDE8DE', borderRadius: 12, paddingHorizontal: 12, marginBottom: 16, backgroundColor: '#FFFFFF' },
  searchInput: { flex: 1, height: '100%', color: '#252A2D', fontSize: 14, marginLeft: 8, paddingVertical: 0 },
  communityCard: { flexDirection: 'row', alignItems: 'center', padding: 12, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 14, marginBottom: 12 },
  imageFrame: { width: 76, height: 76, borderRadius: 38, overflow: 'hidden', backgroundColor: '#F1F5F9' },
  communityImage: { width: '100%', height: '100%' },
  cardInfo: { flex: 1, marginLeft: 14 },
  communityName: { color: '#0F172A', fontSize: 15, fontWeight: '800' },
  communityMeta: { color: '#94A3B8', fontSize: 11, marginTop: 5 },
  openText: { color: PRIMARY_GREEN, fontSize: 11, fontWeight: '800', marginTop: 9 },
  statusText: { color: '#64748B', fontSize: 13, textAlign: 'center', marginVertical: 18 },
  retryButton: { alignSelf: 'center', padding: 8 },
});

export default RecommendedCommunitiesScreen;
