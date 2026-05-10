import React from 'react';
import { Card as RneCard } from 'react-native-elements';
import type { CardProps } from 'react-native-elements';

type CardWithChildren = React.FC<React.PropsWithChildren<CardProps>> &
  Pick<
    typeof RneCard,
    'Divider' | 'FeaturedSubtitle' | 'FeaturedTitle' | 'Image' | 'Title'
  >;

const Card = RneCard as unknown as CardWithChildren;

export default Card;
