import * as React from 'react'
import { Body, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import { main, container, brand, h1, text, code, footer } from './_styles'

interface ReauthenticationEmailProps {
  siteName: string
  siteUrl: string
  recipient: string
  token: string
}

export const ReauthenticationEmail = ({ token }: ReauthenticationEmailProps) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Seu código de verificação Vendy360</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>Vendy360</Text>
        <Heading style={h1}>Código de verificação</Heading>
        <Text style={text}>
          Use o código abaixo para confirmar sua identidade. Ele expira em alguns minutos.
        </Text>
        <Text style={code}>{token}</Text>
        <Text style={footer}>
          Se você não solicitou este código, ignore este e-mail e considere trocar sua senha.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default ReauthenticationEmail
