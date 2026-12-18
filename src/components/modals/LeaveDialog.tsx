import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';

interface LeaveDialogProps {
  visible: boolean;
  onCancel: () => void;
  onConfirmSignOut: () => void;
}

export function LeaveDialog({
  visible,
  onCancel,
  onConfirmSignOut,
}: LeaveDialogProps) {
  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <TouchableWithoutFeedback onPress={onCancel}>
          <View style={styles.scrim} />
        </TouchableWithoutFeedback>

        <View style={styles.dialog}>
          <Text style={styles.dialogTitle}>Leave the chat?</Text>
          <Text style={styles.dialogMessage}>
            You will be signed out of Medi Family. Your chats and family records are securely preserved on this device.
          </Text>

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.stayButton}
              onPress={onCancel}
              activeOpacity={0.8}>
              <Text style={styles.stayButtonText}>Stay</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.signOutButton}
              onPress={onConfirmSignOut}
              activeOpacity={0.8}>
              <Text style={styles.signOutButtonText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  scrim: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(28, 25, 23, 0.5)',
  },
  dialog: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: Colors.paper,
    borderRadius: Radii.xl,
    padding: 22,
    ...Shadows.modal,
  },
  dialogTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 20,
    color: Colors.ink900,
    marginBottom: 8,
  },
  dialogMessage: {
    fontFamily: Fonts.sans,
    fontSize: 13.5,
    color: Colors.ink600,
    lineHeight: 19,
    marginBottom: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  stayButton: {
    flex: 1,
    backgroundColor: Colors.sand50,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  stayButtonText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    color: Colors.ink800,
  },
  signOutButton: {
    flex: 1,
    backgroundColor: Colors.alert,
    borderRadius: Radii.md,
    paddingVertical: 12,
    alignItems: 'center',
    ...Shadows.subtle,
  },
  signOutButtonText: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
    color: '#ffffff',
  },
});
