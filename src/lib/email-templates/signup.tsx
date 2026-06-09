import * as React from 'react'
import { Body, Button, Container, Head, Heading, Html, Link, Preview, Text } from '@react-email/components'
import { main, container, brand, h1, text, link, button, footer } from './_styles'

interface SignupEmailProps {
  siteName: string
  siteUrl: string
  recipient: string
  confirmationUrl: string
}

export const SignupEmail = ({ siteName, siteUrl, recipient, confirmationUrl }: SignupEmailProps) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Confirme seu e-mail na Vendy360</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>Vendy360</Text>
        <Heading style={h1}>Confirme seu e-mail</Heading>
        <Text style={text}>
          Olá! Obrigado por criar sua conta na{' '}
          <Link href={siteUrl} style={link}><strong>{siteName}</strong></Link>.
        </Text>
        <Text style={text}>
          Para ativar o acesso de <strong>{recipient}</strong>, confirme seu e-mail clicando no botão abaixo:
        </Text>
        <Button style={button} href={confirmationUrl}>Confirmar e-mail</Button>
        <Text style={footer}>
          Se você não criou uma conta na Vendy360, pode ignorar este e-mail com segurança.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default SignupEmail
