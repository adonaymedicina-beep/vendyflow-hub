import * as React from 'react'
import { Body, Button, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import { main, container, brand, h1, text, button, footer } from './_styles'

interface EmailChangeEmailProps {
  siteName: string
  siteUrl: string
  recipient: string
  confirmationUrl: string
  newEmail?: string
}

export const EmailChangeEmail = ({ recipient, newEmail, confirmationUrl }: EmailChangeEmailProps) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Confirme a alteração do seu e-mail</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>Vendy360</Text>
        <Heading style={h1}>Confirme seu novo e-mail</Heading>
        <Text style={text}>
          Recebemos uma solicitação para alterar o e-mail da sua conta de <strong>{recipient}</strong>
          {newEmail ? <> para <strong>{newEmail}</strong></> : null}.
        </Text>
        <Text style={text}>Confirme a alteração clicando no botão abaixo:</Text>
        <Button style={button} href={confirmationUrl}>Confirmar novo e-mail</Button>
        <Text style={footer}>
          Se você não solicitou esta alteração, ignore este e-mail e considere trocar sua senha.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default EmailChangeEmail
