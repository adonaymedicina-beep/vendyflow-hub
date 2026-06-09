import * as React from 'react'
import { Body, Button, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import { main, container, brand, h1, text, button, footer } from './_styles'

interface InviteEmailProps {
  siteName: string
  siteUrl: string
  recipient: string
  confirmationUrl: string
}

export const InviteEmail = ({ siteName, confirmationUrl }: InviteEmailProps) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Você foi convidado para a {siteName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>Vendy360</Text>
        <Heading style={h1}>Você foi convidado 🎉</Heading>
        <Text style={text}>
          Você recebeu um convite para fazer parte da equipe na <strong>{siteName}</strong>.
        </Text>
        <Text style={text}>Clique no botão abaixo para aceitar e criar sua conta:</Text>
        <Button style={button} href={confirmationUrl}>Aceitar convite</Button>
        <Text style={footer}>Se você não esperava este convite, pode ignorar este e-mail.</Text>
      </Container>
    </Body>
  </Html>
)

export default InviteEmail
