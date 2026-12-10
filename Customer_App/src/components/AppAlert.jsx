import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppText as Text } from './AppText';
import { fonts } from '../theme/typography';

const PRIMARY_GREEN = '#54AE44';
const alertQueue = [];
let setActiveAlert = null;

export const showAppAlert = (title, message, buttons) => {
  const alert = {
    id: `${Date.now()}-${Math.random()}`,
    title: String(title || ''),
    message: String(message || ''),
    buttons: Array.isArray(buttons) && buttons.length
      ? buttons
      : [{ text: 'OK' }],
  };
  alertQueue.push(alert);
  if (setActiveAlert) setActiveAlert(alertQueue[0]);
};

export const AppAlertProvider = ({ children }) => {
  const [activeAlert, setActiveAlertState] = useState(null);

  useEffect(() => {
    setActiveAlert = setActiveAlertState;
    if (alertQueue.length) setActiveAlertState(alertQueue[0]);
    return () => {
      setActiveAlert = null;
    };
  }, []);

  const dismissAlert = button => {
    alertQueue.shift();
    setActiveAlertState(alertQueue[0] || null);
    if (button?.onPress) button.onPress();
  };

  return (
    <>
      {children}
      <Modal
        visible={Boolean(activeAlert)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => dismissAlert()}>
        <View style={styles.backdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => dismissAlert()}
            accessibilityRole="button"
            accessibilityLabel="Dismiss alert"
          />
          {activeAlert ? (
            <View style={styles.dialog}>
              <Text style={styles.title}>{activeAlert.title}</Text>
              {activeAlert.message ? (
                <Text style={styles.message}>{activeAlert.message}</Text>
              ) : null}
              <View style={[
                styles.buttons,
                activeAlert.buttons.length === 1 && styles.singleButton,
              ]}>
                {activeAlert.buttons.map((button, index) => {
                  const isDestructive = button.style === 'destructive';
                  const isCancel = button.style === 'cancel';
                  return (
                    <TouchableOpacity
                      key={`${activeAlert.id}-${button.text || index}`}
                      style={[
                        styles.button,
                        isCancel && styles.cancelButton,
                        isDestructive && styles.destructiveButton,
                      ]}
                      onPress={() => dismissAlert(button)}
                      activeOpacity={0.8}
                      accessibilityRole="button">
                      <Text style={[
                        styles.buttonText,
                        isCancel && styles.cancelButtonText,
                        isDestructive && styles.destructiveButtonText,
                      ]}>
                        {button.text || 'OK'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
  },
  dialog: {
    width: '100%',
    maxWidth: 420,
    padding: 22,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    elevation: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
  },
  title: {
    color: PRIMARY_GREEN,
    fontSize: 18,
    fontFamily: fonts.inter.bold,
  },
  message: {
    color: '#536256',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 22,
  },
  singleButton: {
    alignSelf: 'flex-end',
  },
  button: {
    minWidth: 88,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: PRIMARY_GREEN,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: fonts.inter.semiBold,
  },
  cancelButton: {
    backgroundColor: '#F1F5F1',
  },
  cancelButtonText: {
    color: '#526052',
  },
  destructiveButton: {
    backgroundColor: '#FEF2F2',
  },
  destructiveButtonText: {
    color: '#EF4444',
  },
});
