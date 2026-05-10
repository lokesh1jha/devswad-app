import React from 'react'
import { Card as ElementsCard } from 'react-native-elements'

type TypedCardProps = React.ComponentProps<typeof ElementsCard> & {
  children?: React.ReactNode
}

type TypedCardComponent = React.FC<TypedCardProps> & typeof ElementsCard

const Card = ElementsCard as unknown as TypedCardComponent

export default Card
