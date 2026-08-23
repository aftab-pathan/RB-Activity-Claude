import { Mail, MapPin, Phone } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';

import { useToast } from '@/components/feedback/Toast';
import { AppHeader } from '@/components/layout/AppHeader';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Surface } from '@/components/ui/Surface';
import { Text } from '@/components/ui/Text';
import { repositories } from '@/data/container';
import {
  type ContactChannel,
  type ContactFieldError,
  type ContactMessage,
  hasErrors,
  validateContactMessage,
} from '@/data/models';
import { useExternalLink } from '@/hooks/useExternalLink';
import { useTheme } from '@/theme';
import { fonts } from '@/theme/typography';

const EMPTY: ContactMessage = { name: '', email: '', subject: '', message: '' };

export default function ContactScreen(): React.JSX.Element {
  const toast = useToast();
  const openLink = useExternalLink();

  const contact = useMemo(() => repositories().contact, []);
  const channels = useMemo(() => contact.listChannels(), [contact]);

  const [draft, setDraft] = useState<ContactMessage>(EMPTY);
  const [errors, setErrors] = useState<ContactFieldError>({});
  const [sending, setSending] = useState(false);

  const update = useCallback((key: keyof ContactMessage, value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }, []);

  const submit = useCallback(async () => {
    const validation = validateContactMessage(draft);
    setErrors(validation);
    if (hasErrors(validation)) return;

    setSending(true);
    const result = await contact.submit(draft);
    setSending(false);

    if (result.ok) {
      setDraft(EMPTY);
      toast.show({ message: 'Your message has been sent, JazakAllah khair.' });
      return;
    }

    // No backend is configured yet, so a failure is expected rather than
    // exceptional: hand the message to the user's mail client instead of losing it.
    toast.show({
      message: 'Could not send from the app — opening your mail app instead.',
      action: {
        label: 'Open',
        onPress: () => void openLink(contact.buildMailtoUrl(draft), 'your mail app'),
      },
      durationMs: 6000,
    });
  }, [contact, draft, openLink, toast]);

  return (
    <Screen edges={['left', 'right']}>
      <AppHeader title="Contact Us" subtitle="We reply within two days" />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        <ScrollView
          contentContainerStyle={{ padding: 18, paddingBottom: 40, gap: 20 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Surface radius="lg" style={{ overflow: 'hidden' }}>
            {channels.map((channel, index) => (
              <ChannelRow
                key={channel.kind}
                channel={channel}
                last={index === channels.length - 1}
                onPress={
                  channel.url
                    ? () => void openLink(channel.url as string, channel.label)
                    : undefined
                }
              />
            ))}
          </Surface>

          <View style={{ gap: 14 }}>
            <Text variant="h2">Send a message</Text>

            <Field
              label="Your name"
              value={draft.name}
              onChangeText={(value) => update('name', value)}
              placeholder="Full name"
              autoComplete="name"
              {...(errors.name ? { error: errors.name } : {})}
            />
            <Field
              label="Your email"
              value={draft.email}
              onChangeText={(value) => update('email', value)}
              placeholder="name@example.com"
              keyboardType="email-address"
              autoComplete="email"
              autoCapitalize="none"
              {...(errors.email ? { error: errors.email } : {})}
            />
            <Field
              label="Subject"
              value={draft.subject}
              onChangeText={(value) => update('subject', value)}
              placeholder="Event correction"
              {...(errors.subject ? { error: errors.subject } : {})}
            />
            <Field
              label="Message"
              value={draft.message}
              onChangeText={(value) => update('message', value)}
              placeholder="Write your message…"
              multiline
              {...(errors.message ? { error: errors.message } : {})}
            />

            <Button
              label="Send message"
              size="lg"
              fullWidth
              loading={sending}
              onPress={() => void submit()}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function ChannelRow({
  channel,
  last,
  onPress,
}: {
  channel: ContactChannel;
  last: boolean;
  onPress?: () => void;
}): React.JSX.Element {
  const theme = useTheme();
  const Icon = channel.kind === 'email' ? Mail : channel.kind === 'phone' ? Phone : MapPin;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'link' : 'text'}
      accessibilityLabel={`${channel.label}: ${channel.value}`}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 13,
        paddingHorizontal: 16,
        paddingVertical: 14,
        backgroundColor: pressed ? theme.colors.surfaceAlt : 'transparent',
        ...(last ? {} : { borderBottomWidth: 1, borderBottomColor: theme.colors.divider }),
      })}
    >
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: theme.radii.pill,
          backgroundColor: theme.colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon size={17} color={theme.colors.primary} strokeWidth={1.8} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="overline" color="textMuted" style={{ marginBottom: 4 }}>
          {channel.label}
        </Text>
        <Text variant="bodyStrong">{channel.value}</Text>
      </View>
    </Pressable>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  error?: string;
  multiline?: boolean;
  keyboardType?: 'default' | 'email-address';
  autoComplete?: 'name' | 'email';
  autoCapitalize?: 'none' | 'sentences';
};

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  multiline = false,
  keyboardType = 'default',
  autoComplete,
  autoCapitalize = 'sentences',
}: FieldProps): React.JSX.Element {
  const theme = useTheme();

  return (
    <View style={{ gap: 7 }}>
      <Text variant="overline" color="textMuted">
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        accessibilityLabel={label}
        {...(autoComplete ? { autoComplete } : {})}
        {...(error ? { accessibilityHint: error } : {})}
        style={{
          minHeight: multiline ? 110 : 48,
          paddingHorizontal: 14,
          paddingVertical: 12,
          textAlignVertical: multiline ? 'top' : 'center',
          borderRadius: theme.radii.md,
          borderWidth: 1,
          borderColor: error ? theme.colors.danger : theme.colors.border,
          backgroundColor: theme.colors.surface,
          color: theme.colors.text,
          fontFamily: fonts.regular,
          fontSize: 15,
        }}
      />
      {error ? (
        <Text variant="caption" color="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
