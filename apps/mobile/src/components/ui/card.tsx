import { View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { cn } from '@/lib/cn';

type CardProps = ViewProps & {
  title?: string;
  description?: string;
};

export function Card({ title, description, className, children, ...rest }: CardProps) {
  return (
    <View className={cn('gap-3 rounded-[32px] border border-background-selected bg-background p-5', className)} {...rest}>
      {(title || description) && (
        <View className="gap-1">
          {title && <ThemedText className="text-[18px] leading-[24px] font-semibold">{title}</ThemedText>}
          {description && (
            <ThemedText type="small" themeColor="textSecondary">
              {description}
            </ThemedText>
          )}
        </View>
      )}
      {children}
    </View>
  );
}
