import * as React from 'react'
import { Body, Button, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import { main, container, brand, h1, text, button, footer } from './_styles'

interface MagicLinkEmailProps {
  siteName: string
  siteUrl: string
  recipient: string
  confirmationUrl: string
}

export const MagicLinkEmail = ({ confirmationUrl }: MagicLinkEmailProps) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Seu link de acesso à Vendy360</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>Vendy360</Text>
        <Heading style={h1}>Acesse sua conta</Heading>
        <Text style={text}>
          Use o botão abaixo para entrar na Vendy360. Este link é válido por tempo limitado e só pode ser usado uma vez.
        </Text>
        <Button style={button} href={confirmationUrl}>Entrar na Vendy360</Button>
        <Text style={footer}>Se você não solicitou este acesso, pode ignorar este e-mail.</Text>
      </Container>
    </Body>
  </Html>
)

export default MagicLinkEmail
