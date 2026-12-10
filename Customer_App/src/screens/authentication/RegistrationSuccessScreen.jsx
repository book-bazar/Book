import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { useStatusBar } from '../../hooks/useStatusBar';
import { RegistrationShell, SuccessIllustration, PRIMARY_GREEN } from './SignupUi';

const RegistrationSuccessScreen = ({ navigation }) => {
  useStatusBar('dark-content', '#F5F7F2');
  return (
    <RegistrationShell navigation={navigation} contentStyle={localStyles.content} showBack={false}>
      <View style={localStyles.illustrationStage}>
        <View style={localStyles.softShape} />
        <View style={localStyles.accentDot} />
        <View style={localStyles.illustration}><SuccessIllustration /></View>
      </View>
      <View style={localStyles.copyBlock}>
        <View style={localStyles.rule} />
        <Text variant="h2" style={localStyles.title}>You’re all set</Text>
        <Text style={localStyles.description}>Your BookBazar account is ready. Let’s find the stories you’ll love next.</Text>
      </View>
      <View style={localStyles.actionArea}>
        <TouchableOpacity style={localStyles.button} onPress={() => navigation.replace('Home')} activeOpacity={0.85}>
          <Text style={localStyles.buttonText}>Explore BookBazar</Text>
          <Text style={localStyles.arrow}>→</Text>
        </TouchableOpacity>
        <Text style={localStyles.footer}>WELCOME TO YOUR READING ROOM</Text>
      </View>
    </RegistrationShell>
  );
};

const localStyles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 15,
    paddingBottom: 24,
  },
  illustrationStage: {
    height: 270,
    marginTop: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  softShape: {
    position: 'absolute',
    width: 238,
    height: 198,
    borderRadius: 118,
    backgroundColor: '#E5F1E1',
    transform: [{ rotate: '-8deg' }],
  },
  accentDot: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#E7B13C',
    top: 38,
    right: 78,
  },
  illustration: {
    zIndex: 1,
    transform: [{ scale: 1.12 }],
  },
  copyBlock: {
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  rule: {
    width: 38,
    height: 4,
    borderRadius: 4,
    backgroundColor: PRIMARY_GREEN,
    marginBottom: 18,
  },
  title: {
    color: '#172019',
    fontSize: 29,
    lineHeight: 35,
    fontWeight: '700',
    textAlign: 'center',
  },
  description: {
    color: '#7F8B82',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 300,
    marginTop: 10,
  },
  actionArea: {
    marginTop: 'auto',
    paddingTop: 34,
  },
  button: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    backgroundColor: PRIMARY_GREEN,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: PRIMARY_GREEN,
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  buttonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  arrow: { color: '#FFFFFF', fontSize: 20, marginLeft: 10 },
  footer: {
    color: '#A7B0A8',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.4,
    textAlign: 'center',
    marginTop: 14,
  },
});
export default RegistrationSuccessScreen;
