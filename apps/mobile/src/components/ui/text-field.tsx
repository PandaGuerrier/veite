import { useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { cn } from '@/lib/cn';

type TextFieldProps = TextInputProps & {
  label?: string;
  hint?: string;
  error?: string | null;
};

export function TextField({ label, hint, error, className, editable, onFocus, onBlur, ...rest }: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const disabled = editable === false;

  return (
    <View className="gap-2">
      {label && <ThemedText type="smallBold">{label}</ThemedText>}
      <TextInput
        placeholderTextColor={theme.textSecondary}
        editable={editable}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        className={cn(
          'border-2 border-transparent bg-background-element px-5 py-3 text-[16px] text-text',
          rest.multiline ? 'rounded-[28px]' : 'rounded-full',
          focused && 'border-background-selected',
          error && 'border-danger',
          disabled && 'opacity-50',
          rest.multiline && 'min-h-[120px]',
          className
        )}
        textAlignVertical={rest.multiline ? 'top' : undefined}
        {...rest}
      />
      {error ? (
        <ThemedText type="small" themeColor="danger">
          {error}
        </ThemedText>
      ) : (
        hint && (
          <ThemedText type="small" themeColor="textSecondary">
            {hint}
          </ThemedText>
        )
      )}
    </View>
  );
}
